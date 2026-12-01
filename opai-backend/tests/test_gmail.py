import base64
import json
from email import message_from_bytes
from urllib.parse import parse_qs, urlparse

import jwt
import pytest
from cryptography.fernet import Fernet

from app.core.config import get_settings
from app.db import SessionLocal
from app.models import GmailConnection, SentMail

from .test_isolation import A, B, UA, UB, c  # noqa: F401

SCOPE = "https://www.googleapis.com/auth/gmail.send"
get_settings().google_client_id = "cid"
get_settings().google_client_secret = "csecret"
get_settings().token_encryption_key = Fernet.generate_key().decode()


class Resp:
    def __init__(self, code, data):
        self.status_code, self._d, self.text = code, data, json.dumps(data)

    def json(self):
        return self._d


class FakeGoogle:
    def __init__(self):
        self.calls = []
        self.scope = f"openid email {SCOPE}"
        self.refresh_ok = True
        self.send_status = 200

    def post(self, url, data=None, json=None, headers=None, timeout=None):
        self.calls.append((url, data, json, headers))
        if url.endswith("/token") and data["grant_type"] == "authorization_code":
            return Resp(200, {"access_token": "AT", "refresh_token": "RT-secret-123", "scope": self.scope,
                              "id_token": jwt.encode({"email": "me@gmail.com"}, "k", algorithm="HS256")})
        if url.endswith("/token"):
            return Resp(200, {"access_token": "AT2"}) if self.refresh_ok else Resp(400, {"error": "invalid_grant"})
        if url.endswith("/revoke"):
            return Resp(200, {})
        if "gmail.googleapis.com" in url:
            return Resp(self.send_status, {"id": "msg123"})
        raise AssertionError(url)


@pytest.fixture()
def g(monkeypatch):
    fake = FakeGoogle()
    monkeypatch.setattr("app.modules.gmail.router.requests.post", fake.post)
    return fake


def connect(c, who, uid_hdr=None):
    url = c.get("/gmail/connect", headers=who).json()["url"]
    q = parse_qs(urlparse(url).query)
    return q, c.post("/gmail/callback", json={"code": "abc", "state": q["state"][0]}, headers=uid_hdr or who)


MAIL = {"to": "prof@iitb.ac.in", "subject": "Internship", "body": "Hello sir", "from_name": "Tiru"}


def test_connect_url_asks_send_only_offline(c, g):
    q, _ = connect(c, A)
    assert q["scope"][0] == f"openid email {SCOPE}" and q["access_type"] == ["offline"] and q["client_id"] == ["cid"]


def test_connect_status_and_token_encrypted_at_rest(c, g):
    _, r = connect(c, A)
    assert r.status_code == 200 and r.json()["email"] == "me@gmail.com"
    assert c.get("/gmail/status", headers=A).json()["connected"] is True
    db = SessionLocal()
    assert "RT-secret-123" not in db.get(GmailConnection, UA).refresh_token_enc
    db.close()
    assert "RT-secret-123" not in json.dumps(c.get("/gmail/status", headers=A).json())


def test_state_bound_to_user_blocks_account_linking_attack(c, g):
    q, _ = connect(c, A)  # attacker (A) makes a link; victim (B) completes it
    r = c.post("/gmail/callback", json={"code": "abc", "state": q["state"][0]}, headers=B)
    assert r.status_code == 400
    assert c.get("/gmail/status", headers=B).json()["connected"] is False
    assert c.post("/gmail/callback", json={"code": "abc", "state": "garbage"}, headers=A).status_code == 400


def test_must_grant_send_scope(c, g):
    g.scope = "openid email"
    _, r = connect(c, A)
    assert r.status_code == 400


def test_send_builds_correct_mail_with_own_token(c, g):
    connect(c, A)
    r = c.post("/gmail/send", json=MAIL, headers=A)
    assert r.status_code == 200
    url, _, body, hdrs = g.calls[-1]
    assert hdrs["Authorization"] == "Bearer AT2"
    m = message_from_bytes(base64.urlsafe_b64decode(body["raw"]))
    assert m["To"] == "prof@iitb.ac.in" and m["Subject"] == "Internship" and "me@gmail.com" in m["From"]
    assert m.get_payload(decode=True).decode().strip() == "Hello sir"


def test_send_requires_own_connection(c, g):
    connect(c, A)
    assert c.post("/gmail/send", json=MAIL, headers=B).status_code == 409  # B can't borrow A's Gmail


def test_header_injection_and_bad_recipient_rejected(c, g):
    connect(c, A)
    assert c.post("/gmail/send", json={**MAIL, "subject": "hi\nBcc: evil@x.com"}, headers=A).status_code == 422
    assert c.post("/gmail/send", json={**MAIL, "from_name": "x\r\nBcc: e@x.com"}, headers=A).status_code == 422
    assert c.post("/gmail/send", json={**MAIL, "to": "a@b.com, c@d.com"}, headers=A).status_code == 422
    assert c.post("/gmail/send", json={**MAIL, "to": "nope"}, headers=A).status_code == 422


def test_daily_cap(c, g):
    connect(c, A)
    get_settings().gmail_daily_cap = 2
    try:
        assert c.post("/gmail/send", json=MAIL, headers=A).status_code == 200
        assert c.post("/gmail/send", json=MAIL, headers=A).status_code == 200
        assert c.post("/gmail/send", json=MAIL, headers=A).status_code == 429
    finally:
        get_settings().gmail_daily_cap = 30


def test_revoked_access_forgets_connection(c, g):
    connect(c, A)
    g.refresh_ok = False
    assert c.post("/gmail/send", json=MAIL, headers=A).status_code == 409
    assert c.get("/gmail/status", headers=A).json()["connected"] is False


def test_disconnect_and_account_delete_revoke(c, g):
    connect(c, A)
    assert c.delete("/gmail/disconnect", headers=A).status_code == 204
    assert any(u.endswith("/revoke") for u, *_ in g.calls)
    assert c.get("/gmail/status", headers=A).json()["connected"] is False
    connect(c, A)
    connect(c, B)
    c.post("/gmail/send", json=MAIL, headers=A)
    c.delete("/me", headers=A)
    db = SessionLocal()
    assert db.get(GmailConnection, UA) is None and db.get(GmailConnection, UB) is not None
    assert db.query(SentMail).filter_by(user_id=UA).count() == 0
    db.close()


def test_status_configured_needs_all_three_settings(c, g, monkeypatch):
    assert c.get("/gmail/status", headers=A).json()["configured"] is True
    monkeypatch.setattr(get_settings(), "google_client_secret", "")  # a client id alone cannot send mail
    assert c.get("/gmail/status", headers=A).json()["configured"] is False
