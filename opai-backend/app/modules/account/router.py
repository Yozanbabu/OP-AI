import requests
from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel, Field
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ...core.auth import current_uid, get_current_user
from ...core.config import get_settings
from ...db import get_db, get_db_server
from ..gmail.router import revoke_and_forget
from ...integrations.r2 import get_r2
from ...models import Conversation, Document, Message, Profile, Subject, UserData, KnowledgeSource

router = APIRouter(prefix="/me", tags=["account"])


class ProfileOut(BaseModel):
    user_id: str
    email: str | None
    display_name: str | None
    model_config = {"from_attributes": True}


class ProfileIn(BaseModel):
    display_name: str = Field(min_length=1, max_length=120)


@router.get("", response_model=ProfileOut)
def me(user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    p = db.get(Profile, user["uid"])
    if not p:  # first login creates the account row
        p = Profile(user_id=user["uid"], email=user["email"], display_name=user["name"])
        db.add(p)
        db.commit()
    return p


@router.patch("", response_model=ProfileOut)
def update_me(body: ProfileIn, user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    p = me(user, db)
    p.display_name = body.display_name
    db.commit()
    return p


@router.delete("", status_code=204)
def delete_account(uid: str = Depends(current_uid), db: Session = Depends(get_db), dbs: Session = Depends(get_db_server),
                   r2=Depends(get_r2)):
    """Erases the user's files (R2), rows (Postgres) and, if configured, their Supabase login."""
    s = get_settings()
    for key in db.scalars(select(Document.object_key).where(Document.user_id == uid)).all():
        try:
            r2.delete_object(Bucket=s.r2_bucket, Key=key)
        except Exception:
            pass  # best effort; orphaned objects live under users/<uid>/ and can be purged by prefix
    for model in (Message, Conversation, Subject, Document, UserData, Profile, KnowledgeSource):
        db.execute(delete(model).where(model.user_id == uid))
    db.commit()
    revoke_and_forget(dbs, uid)  # Gmail token + send log
    if s.supabase_service_role_key and s.supabase_url:  # the ONLY use of the service-role key
        requests.delete(f"{s.supabase_url.rstrip('/')}/auth/v1/admin/users/{uid}", timeout=10,
                        headers={"apikey": s.supabase_service_role_key,
                                 "Authorization": f"Bearer {s.supabase_service_role_key}"})
    return Response(status_code=204)
