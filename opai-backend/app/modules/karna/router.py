from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ...core.auth import current_uid
from ...db import get_db
from ...models import Conversation, Message 


router = APIRouter(prefix="/karna", tags=["karna"])


class ConvOut(BaseModel):
    id: str
    title: str
    model_config = {"from_attributes": True}


class MsgIn(BaseModel):
    content: str = Field(min_length=1, max_length=8000)


class MsgOut(BaseModel):
    id: str
    role: str
    content: str
    model_config = {"from_attributes": True}


def _own_conv(db: Session, uid: str, conv_id: str) -> Conversation:
    # Another user's id returns 404, same as a missing one: no existence leak.
    c = db.scalar(select(Conversation).where(Conversation.id == conv_id, Conversation.user_id == uid))
    if not c:
        raise HTTPException(404, "Not found")
    return c


@router.post("/conversations", response_model=ConvOut, status_code=201)
def create(uid: str = Depends(current_uid), db: Session = Depends(get_db)):
    c = Conversation(user_id=uid)
    db.add(c)
    db.commit()
    return c


@router.get("/conversations", response_model=list[ConvOut])
def list_(uid: str = Depends(current_uid), db: Session = Depends(get_db)):
    return db.scalars(select(Conversation).where(Conversation.user_id == uid).order_by(Conversation.created_at.desc())).all()


@router.get("/conversations/{conv_id}/messages", response_model=list[MsgOut])
def messages(conv_id: str, uid: str = Depends(current_uid), db: Session = Depends(get_db)):
    _own_conv(db, uid, conv_id)
    return db.scalars(select(Message).where(Message.conversation_id == conv_id, Message.user_id == uid)
                      .order_by(Message.created_at)).all()


@router.post("/conversations/{conv_id}/messages", response_model=list[MsgOut], status_code=201)
def send(conv_id: str, body: MsgIn, uid: str = Depends(current_uid), db: Session = Depends(get_db)):
    c = _own_conv(db, uid, conv_id)
    if c.title == "New chat":
        c.title = body.content[:60]
    user_msg = Message(conversation_id=c.id, user_id=uid, role="user", content=body.content)
    # TODO(phase 5): call Groq/Gemini here with only THIS user's history/memory.
    reply = Message(conversation_id=c.id, user_id=uid, role="assistant", content="(KARNA model not connected yet)")
    db.add_all([user_msg, reply])
    db.commit()
    return [user_msg, reply]  


@router.delete("/conversations/{conv_id}", status_code=204)
def delete(conv_id: str, uid: str = Depends(current_uid), db: Session = Depends(get_db)):
    c = _own_conv(db, uid, conv_id)
    db.query(Message).filter(Message.conversation_id == c.id, Message.user_id == uid).delete()
    db.delete(c)
    db.commit()
    return Response(status_code=204)
