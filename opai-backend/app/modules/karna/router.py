from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ...core.auth import current_uid
from ...db import get_db, SessionLocal
from ...core import llm, sse
from ...core.ratelimit import ai_guard
from .prompt import SYSTEM
from threading import Lock
from datetime import datetime, timezone, timedelta
from uuid import UUID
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
    try:
        UUID(conv_id)
    except (ValueError, TypeError):
        raise HTTPException(404, "Not found")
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
                      .order_by(Message.created_at, Message.id)).all()


_active = set()
_lock = Lock()


def claim(conv_id):
    with _lock:
        if conv_id in _active:
            return False
        _active.add(conv_id)
        return True


def release(conv_id):
    with _lock:
        _active.discard(conv_id)


def history(db, uid, conv_id, content):
    _own_conv(db, uid, conv_id)
    rows = db.scalars(select(Message).where(Message.conversation_id == conv_id, Message.user_id == uid)
                      .order_by(Message.created_at.desc(), Message.id.desc()).limit(20)).all()
    return [{'role': 'system', 'content': SYSTEM}] + [
        {'role': r.role, 'content': r.content[:6000]} for r in reversed(rows) if r.role in ('user', 'assistant')
    ] + [{'role': 'user', 'content': content}]


def save_pair(uid, conv_id, content, answer):
    if not answer.strip():
        raise llm.AIUnavailable('AI returned an empty reply. Please retry.')
    with SessionLocal() as db:
        db.info['uid'] = uid
        c = _own_conv(db, uid, conv_id)
        if c.title == 'New chat':
            c.title = content[:60]
        now = datetime.now(timezone.utc)
        user = Message(conversation_id=c.id, user_id=uid, role='user', content=content, created_at=now)
        assistant = Message(conversation_id=c.id, user_id=uid, role='assistant', content=answer, created_at=now + timedelta(microseconds=1))
        db.add_all([user, assistant]); db.commit()
        return [MsgOut.model_validate(m).model_dump() for m in (user, assistant)]


@router.post('/conversations/{conv_id}/messages', response_model=list[MsgOut], status_code=201)
def send(conv_id: str, body: MsgIn, uid: str = Depends(ai_guard), db: Session = Depends(get_db)):
    prompt = history(db, uid, conv_id, body.content)
    db.close()
    if not claim(conv_id):
        raise HTTPException(409, 'A reply is already in progress.')
    try:
        return save_pair(uid, conv_id, body.content, llm.complete(prompt))
    except llm.AIUnavailable as e:
        raise HTTPException(503, str(e)) from None
    finally:
        release(conv_id)


@router.post('/conversations/{conv_id}/stream')
def send_stream(conv_id: str, body: MsgIn, uid: str = Depends(ai_guard), db: Session = Depends(get_db)):
    prompt = history(db, uid, conv_id, body.content)
    db.close()
    def generate():
        if not claim(conv_id):
            yield sse.event('error', message='A reply is already in progress.')
            return
        try:
            parts = []
            for chunk in llm.stream(prompt):
                parts.append(chunk)
                yield sse.event('delta', text=chunk)
            saved = save_pair(uid, conv_id, body.content, ''.join(parts))
            yield sse.event('done', messages=saved)
        except llm.AIUnavailable as e:
            yield sse.event('error', message=str(e))
        except Exception:
            yield sse.event('error', message='Could not save the reply. Please retry.')
        finally:
            release(conv_id)
    return sse.response(generate())


@router.delete("/conversations/{conv_id}", status_code=204)
def delete(conv_id: str, uid: str = Depends(current_uid), db: Session = Depends(get_db)):
    c = _own_conv(db, uid, conv_id)
    db.query(Message).filter(Message.conversation_id == c.id, Message.user_id == uid).delete()
    db.delete(c)
    db.commit()
    return Response(status_code=204)
