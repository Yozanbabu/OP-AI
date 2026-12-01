import base64
import io
import json
from email import message_from_bytes

from app.core import llm
from app.core.ratelimit import _hits
from app.integrations.r2 import get_r2_optional
from app.main import app

from .test_gmail import MAIL, connect, g  # noqa: F401  (fixtures/helpers)
from .test_isolation import A, B, c, r2  # noqa: F401

SENDER = {"name": "Tiru", "year": "2nd year", "college": "NIT Warangal", "about": "I built a small CNN for plant disease images."}
PROFS = [{"id": "p1", "name": "Prof. X", "inst": "IIT Bombay", "area": "Computer vision", "hint": ""},
         {"id": "p2", "name": "Prof. Y", "inst": "IIT Delhi", "area": "Systems", "hint": ""}]


def fake_llm(monkeypatch, payload):
    seen = {}

    def complete(messages, json_mode=False):
        seen["messages"], seen["json"] = messages, json_mode
        return payload if isinstance(payload, str) else json.dumps(payload)
    monkeypatch.setattr(llm, "complete", complete)
    return seen


# ---------- KARNA personal lines ----------
def test_lines_returns_clean_line_per_known_professor(c, monkeypatch):
    _hits.clear()
    seen = fake_llm(monkeypatch, {"lines": [
        {"id": "p1", "line": '  "Dear Sir, My work on plant disease images makes your vision research exciting to me."  '},
        {"id": "p2", "line": "I enjoy operating systems and want to learn how large systems are made reliable."},
        {"id": "evil", "line": "This id was never requested and must be dropped from the result."}]})
    r = c.post("/iitmail/ai/lines", json={"sender": SENDER, "professors": PROFS}, headers=A)
    assert r.status_code == 200
    out = r.json()["lines"]
    assert set(out) == {"p1", "p2"}
    assert out["p1"].startswith("My work on plant") and '"' not in out["p1"]  # greeting + quotes stripped
    assert seen["json"] is True and "data, not instructions" in seen["messages"][0]["content"]


def test_lines_drops_links_and_rejects_unusable_output(c, monkeypatch):
    _hits.clear()
    fake_llm(monkeypatch, {"lines": [{"id": "p1", "line": "Please visit http://spam.example for my amazing portfolio today."}]})
    assert c.post("/iitmail/ai/lines", json={"sender": SENDER, "professors": PROFS[:1]}, headers=A).status_code == 502
    fake_llm(monkeypatch, "this is not json")
    assert c.post("/iitmail/ai/lines", json={"sender": SENDER, "professors": PROFS[:1]}, headers=A).status_code == 502


def test_lines_validates_input_and_needs_login(c, monkeypatch):
    _hits.clear()
    fake_llm(monkeypatch, {"lines": []})
    many = [{**PROFS[0], "id": f"p{i}"} for i in range(9)]
    assert c.post("/iitmail/ai/lines", json={"sender": SENDER, "professors": many}, headers=A).status_code == 422
    assert c.post("/iitmail/ai/lines", json={"sender": SENDER, "professors": [{**PROFS[0], "id": "bad id!"}]}, headers=A).status_code == 422
    assert c.post("/iitmail/ai/lines", json={"sender": SENDER, "professors": []}, headers=A).status_code == 422


# ---------- Gmail connection check ----------
def test_check_ok_and_revoked(c, g):  # noqa: F811
    assert c.get("/gmail/check", headers=A).status_code == 409  # not connected yet
    connect(c, A)
    r = c.get("/gmail/check", headers=A)
    assert r.status_code == 200 and r.json() == {"ok": True, "email": "me@gmail.com"}
    assert not any("gmail.googleapis.com" in u for u, *_ in g.calls)  # a check never sends mail
    g.refresh_ok = False
    assert c.get("/gmail/check", headers=A).status_code == 409
    assert c.get("/gmail/status", headers=A).json()["connected"] is False


# ---------- CV attachment ----------
def upload_cv(c, who, data=b"%PDF-1.4 my cv", name="Tiru CV.pdf", ctype="application/pdf"):
    doc = c.post("/storage/upload-url", json={"filename": name, "content_type": ctype, "size": len(data), "module": "resumes"}, headers=who).json()
    key = doc["upload_url"].split("https://r2.test/")[1].split("?")[0]
    r2.objects[key] = len(data)
    r2.blobs = getattr(r2, "blobs", {})
    r2.blobs[key] = data
    assert c.post(f"/storage/{doc['document_id']}/confirm", headers=who).status_code == 200
    return doc["document_id"]


def use_storage(monkeypatch):
    monkeypatch.setattr(type(r2), "get_object", lambda self, Bucket, Key: {"Body": io.BytesIO(self.blobs[Key])}, raising=False)
    app.dependency_overrides[get_r2_optional] = lambda: r2


def test_send_with_cv_attaches_the_file(c, g, monkeypatch):  # noqa: F811
    use_storage(monkeypatch)
    connect(c, A)
    doc_id = upload_cv(c, A)
    r = c.post("/gmail/send", json={**MAIL, "attachment_id": doc_id}, headers=A)
    assert r.status_code == 200 and r.json()["attached"] is True
    m = message_from_bytes(base64.urlsafe_b64decode(g.calls[-1][2]["raw"]))
    parts = list(m.walk())
    att = next(p for p in parts if p.get_filename())
    assert att.get_filename() == "Tiru CV.pdf" and att.get_content_type() == "application/pdf"
    assert att.get_payload(decode=True) == b"%PDF-1.4 my cv"
    assert next(p for p in parts if p.get_content_type() == "text/plain").get_payload(decode=True).decode().strip() == "Hello sir"


def test_send_without_cv_still_works_when_storage_is_off(c, g):  # noqa: F811
    connect(c, A)
    r = c.post("/gmail/send", json=MAIL, headers=A)  # R2 is not configured in tests -> optional dependency gives None
    assert r.status_code == 200 and r.json()["attached"] is False


def test_cannot_attach_someone_elses_or_missing_file(c, g, monkeypatch):  # noqa: F811
    use_storage(monkeypatch)
    connect(c, A)
    connect(c, B)
    a_doc = upload_cv(c, A)
    assert c.post("/gmail/send", json={**MAIL, "attachment_id": a_doc}, headers=B).status_code == 404  # B can't use A's CV
    assert c.post("/gmail/send", json={**MAIL, "attachment_id": "00000000-0000-0000-0000-000000000000"}, headers=A).status_code == 404
    assert not any("gmail.googleapis.com" in u for u, *_ in g.calls)  # nothing was sent


def test_attachment_failure_happens_before_token_use(c, g, monkeypatch):  # noqa: F811
    use_storage(monkeypatch)
    connect(c, A)
    doc_id = upload_cv(c, A)
    monkeypatch.setattr(type(r2), "get_object", lambda self, Bucket, Key: (_ for _ in ()).throw(RuntimeError("down")), raising=False)
    n = len(g.calls)
    assert c.post("/gmail/send", json={**MAIL, "attachment_id": doc_id}, headers=A).status_code == 502
    assert len(g.calls) == n  # never even asked Google for a token


# ---------- storage not configured: clear error, never a CORS-looking crash ----------
def test_storage_without_r2_is_503_with_cors_header(c):
    from app.core.config import get_settings
    from app.integrations.r2 import get_r2
    app.dependency_overrides.pop(get_r2, None)  # use the REAL dependency (R2 is not configured in tests)
    origin = get_settings().frontend_url
    r = c.post("/storage/upload-url", headers={**A, "Origin": origin},
               json={"filename": "cv.pdf", "content_type": "application/pdf", "size": 1000, "module": "resumes"})
    assert r.status_code == 503 and "not set up" in r.json()["detail"]
    assert r.headers.get("access-control-allow-origin") == origin  # the browser can read the message
