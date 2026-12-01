"""Send mail from the USER'S OWN Gmail via Google OAuth (scope gmail.send only: can send, cannot read the inbox).

Flow: GET /connect -> Google consent -> Google redirects to the FRONTEND (/gmail/callback) -> frontend POSTs
{code,state} here WITH the user's session token. `state` is bound to the user who started the flow, so a link an
attacker generated can't attach a victim's Gmail to the attacker's account.
Refresh tokens are encrypted at rest (Fernet) and live in a table clients cannot read."""
import base64
import json
import re
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from email.utils import formataddr
from urllib.parse import urlencode

import jwt
import requests
from cryptography.fernet import Fernet, InvalidToken
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from ...core.auth import current_uid
from ...core.config import get_settings
from ...db import get_db_server
from ...integrations.r2 import get_r2_optional
from ...models import Document, GmailConnection, SentMail

router = APIRouter(prefix="/gmail", tags=["gmail"])

AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN_URL = "https://oauth2.googleapis.com/token"
REVOKE_URL = "https://oauth2.googleapis.com/revoke"
SEND_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send"
SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send"
MAX_ATTACH = 10 * 1024 * 1024  # Gmail allows ~25 MB per message; keep room for base64 growth
EMAIL_RE = re.compile(r"^[^@\s<>,;\"]+@[^@\s<>,;\"]+\.[^@\s<>,;\"]+$")


def _fernet() -> Fernet:
    s = get_settings()
    if not (s.google_client_id and s.google_client_secret and s.token_encryption_key):
        raise HTTPException(503, "Gmail is not configured on the server")
    return Fernet(s.token_encryption_key.encode())


def _configured() -> bool:
    s = get_settings()
    return bool(s.google_client_id and s.google_client_secret and s.token_encryption_key)


def _google(url: str, **kw):
    try:
        return requests.post(url, timeout=15, **kw)
    except requests.RequestException:
        raise HTTPException(502, "Could not reach Google")


class CallbackIn(BaseModel):
    code: str = Field(min_length=1, max_length=2000)
    state: str = Field(min_length=1, max_length=2000)


class SendIn(BaseModel):
    to: str
    subject: str = Field(min_length=1, max_length=200)
    body: str = Field(min_length=1, max_length=20000)
    from_name: str | None = Field(None, max_length=80)
    attachment_id: str | None = Field(None, max_length=64)  # a READY file from the user's own storage (e.g. their CV)


@router.get("/connect")
def connect(uid: str = Depends(current_uid)):
    f, s = _fernet(), get_settings()
    state = f.encrypt(json.dumps({"u": uid, "p": "gmail"}).encode()).decode()
    q = urlencode({
        "client_id": s.google_client_id, "redirect_uri": s.gmail_redirect, "response_type": "code",
        "scope": f"openid email {SEND_SCOPE}", "access_type": "offline", "prompt": "consent",
        "include_granted_scopes": "true", "state": state,
    })
    return {"url": f"{AUTH_URL}?{q}"}


@router.post("/callback")
def callback(body: CallbackIn, uid: str = Depends(current_uid), db: Session = Depends(get_db_server)):
    f, s = _fernet(), get_settings()
    try:
        st = json.loads(f.decrypt(body.state.encode(), ttl=600))
    except (InvalidToken, ValueError):
        raise HTTPException(400, "Invalid or expired connection request. Try again.")
    if st.get("p") != "gmail" or st.get("u") != uid:  # state must belong to THIS signed-in user
        raise HTTPException(400, "Invalid connection request.")
    r = _google(TOKEN_URL, data={
        "code": body.code, "client_id": s.google_client_id, "client_secret": s.google_client_secret,
        "redirect_uri": s.gmail_redirect, "grant_type": "authorization_code"})
    if r.status_code != 200:
        raise HTTPException(400, "Google rejected the sign-in. Try again.")
    tok = r.json()
    if SEND_SCOPE not in (tok.get("scope") or "").split():
        raise HTTPException(400, "Permission to send email was not granted.")
    if not tok.get("refresh_token"):
        raise HTTPException(400, "Google did not return offline access. Remove OPAI from your Google account's connected apps and retry.")
    try:
        email = jwt.decode(tok["id_token"], options={"verify_signature": False}).get("email")  # straight from Google over TLS
    except Exception:
        email = None
    if not email:
        raise HTTPException(400, "Could not read your Google email.")
    enc = f.encrypt(tok["refresh_token"].encode()).decode()
    row = db.get(GmailConnection, uid)
    if row:
        row.google_email, row.refresh_token_enc = email, enc
    else:
        db.add(GmailConnection(user_id=uid, google_email=email, refresh_token_enc=enc))
    db.commit()
    return {"connected": True, "email": email}


@router.get("/status")
def status(uid: str = Depends(current_uid), db: Session = Depends(get_db_server)):
    row = db.get(GmailConnection, uid)
    sent_today = db.scalar(select(func.count()).select_from(SentMail).where(
        SentMail.user_id == uid, SentMail.sent_at >= datetime.now(timezone.utc) - timedelta(hours=24))) or 0
    cap = get_settings().gmail_daily_cap
    return {"connected": bool(row), "email": row.google_email if row else None,
            "configured": _configured(), "remaining_today": max(0, cap - sent_today)}


def revoke_and_forget(db: Session, uid: str) -> None:
    """Revoke at Google (best effort) and delete the stored token + send log. Also used by account deletion."""
    row = db.get(GmailConnection, uid)
    if row:
        try:
            requests.post(REVOKE_URL, data={"token": _fernet().decrypt(row.refresh_token_enc.encode()).decode()}, timeout=10)
        except Exception:
            pass
    db.execute(delete(GmailConnection).where(GmailConnection.user_id == uid))
    db.execute(delete(SentMail).where(SentMail.user_id == uid))
    db.commit()


@router.delete("/disconnect", status_code=204)
def disconnect(uid: str = Depends(current_uid), db: Session = Depends(get_db_server)):
    revoke_and_forget(db, uid)



def _load_attachment(db: Session, uid: str, doc_id: str, r2):
    """Fetch the user's OWN stored file. The row is filtered by the verified uid because this session bypasses RLS."""
    d = db.scalar(select(Document).where(Document.id == doc_id, Document.user_id == uid, Document.status == "ready"))
    if not d:
        raise HTTPException(404, "Attachment not found. Pick your CV again.")
    if d.size_bytes > MAX_ATTACH:
        raise HTTPException(413, "Attachment is larger than 10 MB.")
    if r2 is None:
        raise HTTPException(503, "File storage is not configured on the server")
    try:
        data = r2.get_object(Bucket=get_settings().r2_bucket, Key=d.object_key)["Body"].read(MAX_ATTACH + 1)
    except Exception:
        raise HTTPException(502, "Could not read the attachment from storage")
    if len(data) > MAX_ATTACH:
        raise HTTPException(413, "Attachment is larger than 10 MB.")
    return d, data


def _access_token(db: Session, row: GmailConnection) -> str:
    """Exchange the stored refresh token. If the user revoked access at Google, forget the connection."""
    f, s = _fernet(), get_settings()
    r = _google(TOKEN_URL, data={"client_id": s.google_client_id, "client_secret": s.google_client_secret,
                                 "refresh_token": f.decrypt(row.refresh_token_enc.encode()).decode(),
                                 "grant_type": "refresh_token"})
    if r.status_code != 200:
        if "invalid_grant" in r.text:
            db.delete(row)
            db.commit()
            raise HTTPException(409, "Gmail access was removed. Connect again.")
        raise HTTPException(502, "Google token error")
    return r.json()["access_token"]


@router.get("/check")
def check(uid: str = Depends(current_uid), db: Session = Depends(get_db_server)):
    """Prove the saved connection still works (without sending anything)."""
    row = db.get(GmailConnection, uid)
    if not row:
        raise HTTPException(409, "Connect your Gmail first.")
    _access_token(db, row)
    return {"ok": True, "email": row.google_email}


@router.post("/send")
def send(body: SendIn, uid: str = Depends(current_uid), db: Session = Depends(get_db_server), r2=Depends(get_r2_optional)):
    f, s = _fernet(), get_settings()
    row = db.get(GmailConnection, uid)  # only THIS user's connection, by verified uid
    if not row:
        raise HTTPException(409, "Connect your Gmail first.")
    to = body.to.strip()
    if not EMAIL_RE.match(to) or any(c in body.subject + (body.from_name or "") for c in "\r\n"):
        raise HTTPException(422, "Invalid recipient or header")
    used = db.scalar(select(func.count()).select_from(SentMail).where(
        SentMail.user_id == uid, SentMail.sent_at >= datetime.now(timezone.utc) - timedelta(hours=24))) or 0
    if used >= s.gmail_daily_cap:
        raise HTTPException(429, f"Daily limit of {s.gmail_daily_cap} emails reached. Try again tomorrow.")

    attach = _load_attachment(db, uid, body.attachment_id, r2) if body.attachment_id else None  # fail before using the token
    access = _access_token(db, row)

    msg = EmailMessage()
    msg["To"] = to
    msg["Subject"] = body.subject
    msg["From"] = formataddr((body.from_name or "", row.google_email))
    msg.set_content(body.body)
    if attach:
        doc, data = attach
        maintype, _, subtype = (doc.content_type or "application/octet-stream").partition("/")
        fname = re.sub(r'[\r\n"\\/]', "_", doc.filename)[:120]
        msg.add_attachment(data, maintype=maintype or "application", subtype=subtype or "octet-stream", filename=fname)
    raw = base64.urlsafe_b64encode(msg.as_bytes()).decode()
    try:
        g = requests.post(SEND_URL, json={"raw": raw}, timeout=20,
                          headers={"Authorization": f"Bearer {access}"})
    except requests.RequestException:
        raise HTTPException(502, "Could not reach Gmail")
    if g.status_code == 429:
        raise HTTPException(429, "Gmail is rate-limiting you. Try again later.")
    if g.status_code != 200:
        raise HTTPException(502, "Gmail rejected the message")
    db.add(SentMail(user_id=uid, to_addr=to, subject=body.subject[:300], gmail_message_id=g.json().get("id")))
    db.commit()
    return {"sent": True, "attached": bool(attach), "remaining_today": max(0, s.gmail_daily_cap - used - 1)}
