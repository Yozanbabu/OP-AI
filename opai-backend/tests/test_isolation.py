"""Two users, one database. Neither may read, change, delete or download the other's data."""
import uuid

import pytest
from fastapi import Header
from fastapi.testclient import TestClient

from app.core.auth import get_current_user
from app.db import Base, engine
from app.integrations.r2 import get_r2
from app.main import app


class FakeR2:
    def __init__(self):
        self.objects: dict[str, int] = {}
        self.deleted: list[str] = []

    def generate_presigned_url(self, op, Params, ExpiresIn):
        return f"https://r2.test/{Params['Key']}?op={op}"

    def head_object(self, Bucket, Key):
        if Key not in self.objects:
            raise KeyError(Key)
        return {"ContentLength": self.objects[Key]}

    def delete_object(self, Bucket, Key):
        self.deleted.append(Key)
        self.objects.pop(Key, None)


r2 = FakeR2()
UA, UB = str(uuid.uuid4()), str(uuid.uuid4())
A, B = {"X-Test-User": UA}, {"X-Test-User": UB}


def fake_auth(x_test_user: str = Header(...)):
    return {"uid": x_test_user, "email": "t@x.com", "name": "T"}


@pytest.fixture()
def c():
    app.dependency_overrides[get_current_user] = fake_auth  # scoped to these tests only
    app.dependency_overrides[get_r2] = lambda: r2
    yield _client()
    app.dependency_overrides.clear()


def _client():
    if engine.dialect.name == "postgresql":  # schema comes from supabase/migrations; just reset rows + seed auth.users
        with engine.begin() as conn:
            conn.exec_driver_sql("truncate public.karna_knowledge, public.messages, public.conversations, public.subjects, public.documents, public.profiles, public.user_data, public.gmail_connections, public.sent_mail")
            conn.exec_driver_sql("delete from auth.users")
            for u in (UA, UB):
                conn.exec_driver_sql("insert into auth.users(id) values (%s::uuid)", (u,))
    else:
        Base.metadata.drop_all(engine)
        Base.metadata.create_all(engine)
    r2.objects.clear()
    r2.deleted.clear()
    return TestClient(app)


def test_subjects_isolated(c):
    sid = c.post("/academics/subjects", json={"name": "DSA", "credits": 4}, headers=A).json()["id"]
    assert c.get("/academics/subjects", headers=B).json() == []
    assert c.put(f"/academics/subjects/{sid}", json={"name": "hacked"}, headers=B).status_code == 404
    assert c.delete(f"/academics/subjects/{sid}", headers=B).status_code == 404
    assert c.get("/academics/subjects", headers=A).json()[0]["name"] == "DSA"


def test_chats_isolated(c, monkeypatch):
    from app.core import llm
    monkeypatch.setattr(llm, "complete", lambda prompt: "mock reply")
    cid = c.post("/karna/conversations", headers=A).json()["id"]
    assert c.post(f"/karna/conversations/{cid}/messages", json={"content": "my secret"}, headers=A).status_code == 201
    assert c.get("/karna/conversations", headers=B).json() == []
    assert c.get(f"/karna/conversations/{cid}/messages", headers=B).status_code == 404
    assert c.post(f"/karna/conversations/{cid}/messages", json={"content": "x"}, headers=B).status_code == 404
    assert c.delete(f"/karna/conversations/{cid}", headers=B).status_code == 404
    assert len(c.get(f"/karna/conversations/{cid}/messages", headers=A).json()) == 2


def _upload(c, who, size=1000, name="cv.pdf", ctype="application/pdf"):
    r = c.post("/storage/upload-url", json={"filename": name, "content_type": ctype, "size": size, "module": "resumes"}, headers=who)
    return r


def test_storage_flow_and_key_is_namespaced(c):
    r = _upload(c, A)
    assert r.status_code == 201
    doc = r.json()
    assert f"users/{UA}/resumes/" in doc["upload_url"]
    # not downloadable until confirmed
    assert c.get(f"/storage/{doc['document_id']}/download-url", headers=A).status_code == 404
    key = next(k for k in [doc["upload_url"].split("https://r2.test/")[1].split("?")[0]])
    r2.objects[key] = 1000  # simulate the browser's PUT
    assert c.post(f"/storage/{doc['document_id']}/confirm", headers=A).status_code == 200
    assert c.get(f"/storage/{doc['document_id']}/download-url", headers=A).status_code == 200


def test_storage_isolated(c):
    doc = _upload(c, A).json()
    key = doc["upload_url"].split("https://r2.test/")[1].split("?")[0]
    r2.objects[key] = 1000
    did = doc["document_id"]
    c.post(f"/storage/{did}/confirm", headers=A)
    assert c.get("/storage", headers=B).json() == []
    assert c.get(f"/storage/{did}/download-url", headers=B).status_code == 404
    assert c.post(f"/storage/{did}/confirm", headers=B).status_code == 404
    assert c.delete(f"/storage/{did}", headers=B).status_code == 404
    assert len(c.get("/storage", headers=A).json()) == 1


def test_storage_rules(c):
    assert _upload(c, A, ctype="application/x-msdownload", name="a.exe").status_code == 415
    assert _upload(c, A, size=2 * 1024 * 1024).status_code == 413  # over per-file cap (1 MB in tests)
    assert _upload(c, A, size=700_000).status_code == 201
    assert _upload(c, A, size=700_000).status_code == 413  # quota (1 MB in tests)
    assert _upload(c, B, size=700_000).status_code == 201  # B's quota is separate


def test_size_mismatch_rejected(c):
    doc = _upload(c, A, size=1000).json()
    key = doc["upload_url"].split("https://r2.test/")[1].split("?")[0]
    r2.objects[key] = 5  # client lied about size
    assert c.post(f"/storage/{doc['document_id']}/confirm", headers=A).status_code == 400
    assert key in r2.deleted


def test_delete_account_only_wipes_self(c):
    doc = _upload(c, A).json()
    c.post("/academics/subjects", json={"name": "A-sub"}, headers=A)
    c.post("/academics/subjects", json={"name": "B-sub"}, headers=B)
    assert c.delete("/me", headers=A).status_code == 204
    assert c.get("/academics/subjects", headers=A).json() == []
    assert len(c.get("/academics/subjects", headers=B).json()) == 1
    assert any(f"users/{UA}/" in k for k in r2.deleted)


@pytest.mark.skipif(engine.dialect.name != "postgresql", reason="RLS needs Postgres")
def test_rls_blocks_even_without_app_filter(c):
    """Bypass every app-level user_id filter: the database itself must still hide the other user's rows."""
    from sqlalchemy import text
    from app.db import SessionLocal
    c.post("/academics/subjects", json={"name": "A-secret"}, headers=A)
    db = SessionLocal()
    db.info["uid"] = UB
    assert db.execute(text("select count(*) from subjects")).scalar() == 0  # no WHERE clause at all
    # and B cannot insert a row claiming to be A
    from sqlalchemy.exc import DBAPIError
    with pytest.raises(DBAPIError):
        db.execute(text("insert into subjects(user_id, name) values (:u, 'forged')"), {"u": UA})
    db.rollback()
    db.close()
