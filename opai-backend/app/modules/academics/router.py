from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ...core.auth import current_uid
from ...db import get_db
from ...models import Subject

router = APIRouter(prefix="/academics/subjects", tags=["academics"])


class SubjectIn(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    credits: int = Field(0, ge=0, le=30)
    grade: str | None = Field(None, max_length=4)
    attendance_pct: float | None = Field(None, ge=0, le=100)


class SubjectOut(SubjectIn):
    id: str
    model_config = {"from_attributes": True}


def _own(db: Session, uid: str, sid: str) -> Subject:
    s = db.scalar(select(Subject).where(Subject.id == sid, Subject.user_id == uid))
    if not s:
        raise HTTPException(404, "Not found")
    return s


@router.get("", response_model=list[SubjectOut])
def list_(uid: str = Depends(current_uid), db: Session = Depends(get_db)):
    return db.scalars(select(Subject).where(Subject.user_id == uid)).all()


@router.post("", response_model=SubjectOut, status_code=201)
def create(body: SubjectIn, uid: str = Depends(current_uid), db: Session = Depends(get_db)):
    s = Subject(user_id=uid, **body.model_dump())
    db.add(s)
    db.commit()
    return s


@router.put("/{sid}", response_model=SubjectOut)
def update(sid: str, body: SubjectIn, uid: str = Depends(current_uid), db: Session = Depends(get_db)):
    s = _own(db, uid, sid)
    for k, v in body.model_dump().items():
        setattr(s, k, v)
    db.commit()
    return s


@router.delete("/{sid}", status_code=204)
def delete(sid: str, uid: str = Depends(current_uid), db: Session = Depends(get_db)):
    db.delete(_own(db, uid, sid))
    db.commit()
    return Response(status_code=204)
