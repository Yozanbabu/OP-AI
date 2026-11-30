"""Private files in Cloudflare R2. Flow: request upload URL -> browser PUTs straight to R2 -> confirm.
R2 has no RLS, so ownership is enforced here: every URL is minted only after checking the documents table."""
import re
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ...core.auth import current_uid
from ...core.config import get_settings
from ...db import get_db
from ...integrations.r2 import get_r2
from ...models import Document

router = APIRouter(prefix="/storage", tags=["storage"])

ALLOWED_TYPES = {
    "application/pdf", "image/png", "image/jpeg", "image/webp", "text/plain", "text/markdown",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}
Module = Literal["karna", "academics", "resumes", "projects", "internships", "personal"]
URL_TTL = 300  # seconds


class UploadIn(BaseModel):
    filename: str = Field(min_length=1, max_length=200)
    content_type: str
    size: int = Field(gt=0)
    module: Module = "personal"


class UploadOut(BaseModel):
    document_id: str
    upload_url: str
    headers: dict[str, str]
    expires_in: int = URL_TTL


class DocOut(BaseModel):
    id: str
    module: str
    filename: str
    content_type: str
    size_bytes: int
    model_config = {"from_attributes": True}


def _own(db: Session, uid: str, doc_id: str, status: str | None = None) -> Document:
    q = select(Document).where(Document.id == doc_id, Document.user_id == uid)
    if status:
        q = q.where(Document.status == status)
    d = db.scalar(q)
    if not d:
        raise HTTPException(404, "Not found")
    return d


@router.post("/upload-url", response_model=UploadOut, status_code=201)
def upload_url(body: UploadIn, uid: str = Depends(current_uid), db: Session = Depends(get_db), r2=Depends(get_r2)):
    s = get_settings()
    if body.content_type not in ALLOWED_TYPES:
        raise HTTPException(415, "File type not allowed")
    if body.size > s.max_upload_mb * 1024 * 1024:
        raise HTTPException(413, f"Max file size is {s.max_upload_mb} MB")
    used = db.scalar(select(func.coalesce(func.sum(Document.size_bytes), 0)).where(Document.user_id == uid)) or 0
    if used + body.size > s.storage_quota_mb * 1024 * 1024:
        raise HTTPException(413, f"Storage quota of {s.storage_quota_mb} MB reached")

    safe = re.sub(r"[^A-Za-z0-9._-]", "_", body.filename)[-80:]
    doc = Document(user_id=uid, module=body.module, object_key="", filename=body.filename[:200],
                   content_type=body.content_type, size_bytes=body.size)
    db.add(doc)
    db.flush()  # assigns doc.id
    doc.object_key = f"users/{uid}/{body.module}/{doc.id}-{safe}"
    db.commit()
    url = r2.generate_presigned_url(
        "put_object",
        Params={"Bucket": s.r2_bucket, "Key": doc.object_key, "ContentType": body.content_type, "ContentLength": body.size},
        ExpiresIn=URL_TTL,
    )
    return UploadOut(document_id=doc.id, upload_url=url, headers={"Content-Type": body.content_type})


@router.post("/{doc_id}/confirm", response_model=DocOut)
def confirm(doc_id: str, uid: str = Depends(current_uid), db: Session = Depends(get_db), r2=Depends(get_r2)):
    d = _own(db, uid, doc_id)
    try:
        head = r2.head_object(Bucket=get_settings().r2_bucket, Key=d.object_key)
    except Exception:
        raise HTTPException(400, "Upload not found in storage")
    if head.get("ContentLength") != d.size_bytes:  # never trust the declared size
        r2.delete_object(Bucket=get_settings().r2_bucket, Key=d.object_key)
        db.delete(d)
        db.commit()
        raise HTTPException(400, "Uploaded size does not match")
    d.status = "ready"
    db.commit()
    return d


@router.get("", response_model=list[DocOut])
def list_(uid: str = Depends(current_uid), db: Session = Depends(get_db)):
    return db.scalars(select(Document).where(Document.user_id == uid, Document.status == "ready")
                      .order_by(Document.created_at.desc())).all()


@router.get("/{doc_id}/download-url")
def download_url(doc_id: str, uid: str = Depends(current_uid), db: Session = Depends(get_db), r2=Depends(get_r2)):
    d = _own(db, uid, doc_id, status="ready")
    safe = re.sub(r'[^A-Za-z0-9._ -]', "_", d.filename)
    url = r2.generate_presigned_url(
        "get_object",
        Params={"Bucket": get_settings().r2_bucket, "Key": d.object_key,
                "ResponseContentDisposition": f'attachment; filename="{safe}"'},
        ExpiresIn=URL_TTL,
    )
    return {"url": url, "expires_in": URL_TTL}


@router.delete("/{doc_id}", status_code=204)
def delete(doc_id: str, uid: str = Depends(current_uid), db: Session = Depends(get_db), r2=Depends(get_r2)):
    d = _own(db, uid, doc_id)
    r2.delete_object(Bucket=get_settings().r2_bucket, Key=d.object_key)
    db.delete(d)
    db.commit()
    return Response(status_code=204)
