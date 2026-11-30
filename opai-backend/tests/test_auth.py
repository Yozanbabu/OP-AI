"""Token verification: only a valid, unexpired Supabase token for THIS project is accepted."""
import time
import uuid

import jwt
from fastapi.testclient import TestClient

from app.db import Base, engine
from app.main import app

SECRET = "test-secret-test-secret-test-secret-1234"
ISS = "https://testproj.supabase.co/auth/v1"
Base.metadata.create_all(engine)
client = TestClient(app)


def token(**over):
    claims = {"sub": str(uuid.uuid4()), "aud": "authenticated", "role": "authenticated", "iss": ISS,
              "email": "a@b.com", "exp": int(time.time()) + 600}
    claims.update(over)
    return jwt.encode({k: v for k, v in claims.items() if v is not None}, SECRET, algorithm="HS256")


def get(tok=None):
    return client.get("/me", headers={"Authorization": f"Bearer {tok}"} if tok else {})


def test_valid_token_ok():
    assert get(token()).status_code == 200


def test_rejects_missing_junk_expired_wrong_aud_wrong_iss_anon_wrong_secret():
    assert get().status_code == 401
    assert get("junk").status_code == 401
    assert get(token(exp=int(time.time()) - 10)).status_code == 401
    assert get(token(aud="other")).status_code == 401
    assert get(token(iss="https://evil.supabase.co/auth/v1")).status_code == 401
    assert get(token(is_anonymous=True)).status_code == 401
    assert get(token(role="anon")).status_code == 401
    assert get(token(sub="not-a-uuid")).status_code == 401
    forged = jwt.encode({"sub": str(uuid.uuid4()), "aud": "authenticated", "role": "authenticated", "iss": ISS,
                         "exp": int(time.time()) + 600}, "x" * 40, algorithm="HS256")
    assert get(forged).status_code == 401


def test_rejects_alg_none():
    none = jwt.encode({"sub": str(uuid.uuid4()), "aud": "authenticated", "iss": ISS,
                       "exp": int(time.time()) + 600}, key=None, algorithm="none")
    assert get(none).status_code == 401
