from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel, StringConstraints
from sqlalchemy import delete as sql_delete, select
from sqlalchemy.orm import Session

from ...core.auth import current_uid
from ...db import get_db
from ...models import Conversation, Message

router = APIRouter(prefix="/karna", tags=["karna"])

DEFAULT_TITLE = "New chat"
HISTORY_LIMIT = 20  # how many past messages the model will see

# Strips spaces first, then checks length, so "   " is rejected.
MsgContent = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=8000)]


class ConvOut(BaseModel):
    id: str
    title: str
    model_config = {"from_attributes": True}


class ConvPatch(BaseModel):
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]


class MsgIn(BaseModel):
    content: MsgContent


class MsgOut(BaseModel):
    id: str
    role: str
    content: str
    model_config = {"from_attributes": True}


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _own_conv(db: Session, uid: str, conv_id: str) -> Conversation:
    # Another user's id returns 404, same as a missing one: no existence leak.
    c = db.scalar(select(Conversation).where(Conversation.id == conv_id, Conversation.user_id == uid))
    if not c:
        raise HTTPException(404, "Not found")
    return c


def _recent_history(db: Session, uid: str, conv_id: str) -> list[Message]:
    """Last N messages of THIS user's conversation, oldest first."""
    rows = db.scalars(
        select(Message)
        .where(Message.conversation_id == conv_id, Message.user_id == uid)
        .order_by(Message.created_at.desc())
        .limit(HISTORY_LIMIT)
    ).all()
    return list(reversed(rows))


def generate_reply(history: list[Message]) -> str:
    # TODO(phase 5): call Groq/Gemini with `history` (only this user's messages).
    return "(KARNA model not connected yet)"


@router.post("/conversations", response_model=ConvOut, status_code=201)
def create(uid: str = Depends(current_uid), db: Session = Depends(get_db)):
    c = Conversation(user_id=uid, title=DEFAULT_TITLE)
    db.add(c)
    db.commit()
    db.refresh(c)
    return c


@router.get("/conversations", response_model=list[ConvOut])
def list_(
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    uid: str = Depends(current_uid),
    db: Session = Depends(get_db),
):
    stmt = (
        select(Conversation)
        .where(Conversation.user_id == uid)
        .order_by(Conversation.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    return db.scalars(stmt).all()


@router.patch("/conversations/{conv_id}", response_model=ConvOut)
def rename(conv_id: str, body: ConvPatch, uid: str = Depends(current_uid), db: Session = Depends(get_db)):
    c = _own_conv(db, uid, conv_id)
    c.title = body.title
    db.commit()
    db.refresh(c)
    return c


@router.get("/conversations/{conv_id}/messages", response_model=list[MsgOut])
def messages(
    conv_id: str,
    limit: int = Query(100, ge=1, le=200),
    offset: int = Query(0, ge=0),
    uid: str = Depends(current_uid),
    db: Session = Depends(get_db),
):
    _own_conv(db, uid, conv_id)
    stmt = (
        select(Message)
        .where(Message.conversation_id == conv_id, Message.user_id == uid)
        .order_by(Message.created_at)
        .limit(limit)
        .offset(offset)
    )
    return db.scalars(stmt).all()


@router.post("/conversations/{conv_id}/messages", response_model=list[MsgOut], status_code=201)
def send(conv_id: str, body: MsgIn, uid: str = Depends(current_uid), db: Session = Depends(get_db)):
    c = _own_conv(db, uid, conv_id)

    if c.title == DEFAULT_TITLE:
        c.title = " ".join(body.content.split())[:60]

    # 1) Save the user's message first, so it survives even if the model fails.
    sent_at = _now()
    user_msg = Message(conversation_id=c.id, user_id=uid, role="user", content=body.content, created_at=sent_at)
    db.add(user_msg)
    db.commit()

    # 2) Call the model with only this user's history.
    try:
        text = generate_reply(_recent_history(db, uid, c.id))
    except Exception:
        raise HTTPException(502, "The model is unavailable. Please try again.")

    # 3) Save the reply with a strictly later timestamp, so ordering never ties.
    reply_at = max(_now(), sent_at + timedelta(milliseconds=1))
    reply = Message(conversation_id=c.id, user_id=uid, role="assistant", content=text, created_at=reply_at)
    db.add(reply)
    db.commit()

    db.refresh(user_msg)
    db.refresh(reply)
    return [user_msg, reply]


@router.delete("/conversations/{conv_id}", status_code=204)
def delete(conv_id: str, uid: str = Depends(current_uid), db: Session = Depends(get_db)):
    c = _own_conv(db, uid, conv_id)
    db.execute(sql_delete(Message).where(Message.conversation_id == c.id, Message.user_id == uid))
    db.delete(c)
    db.commit()
    return Response(status_code=204)
