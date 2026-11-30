import json

from .test_isolation import A, B, UA, UB, c, r2  # noqa: F401  (fixtures/helpers)


def test_roundtrip_and_overwrite(c):
    assert c.get("/data", headers=A).json() == {}
    assert c.put("/data/opai-academics-v1", json={"value": {"msgs": [1, 2], "x": "y"}}, headers=A).status_code == 204
    assert c.put("/data/opai-hk-saved", json={"value": []}, headers=A).status_code == 204
    assert c.put("/data/opai-academics-v1", json={"value": {"msgs": [9]}}, headers=A).status_code == 204
    assert c.get("/data", headers=A).json() == {"opai-academics-v1": {"msgs": [9]}, "opai-hk-saved": []}


def test_data_isolated(c):
    c.put("/data/opai-resume-v1", json={"value": {"name": "A-secret"}}, headers=A)
    assert c.get("/data", headers=B).json() == {}
    c.put("/data/opai-resume-v1", json={"value": {"name": "B-own"}}, headers=B)  # same key, different user
    assert c.get("/data", headers=A).json()["opai-resume-v1"] == {"name": "A-secret"}
    c.delete("/data/opai-resume-v1", headers=B)
    assert c.get("/data", headers=A).json()["opai-resume-v1"] == {"name": "A-secret"}
    c.delete("/data", headers=B)
    assert "opai-resume-v1" in c.get("/data", headers=A).json()


def test_bad_keys_and_limits(c):
    for bad in ["theme", "opai-", "opai-UPPER", "opai-a_b", "x" * 80]:
        assert c.put(f"/data/{bad}", json={"value": 1}, headers=A).status_code in (404, 422)
    big = {"value": "x" * (2 * 1024 * 1024 + 10)}
    assert c.put("/data/opai-karna-v1", json=big, headers=A).status_code == 413
    chunk = {"value": "x" * (1900 * 1024)}
    for i in range(5):
        assert c.put(f"/data/opai-k{i}", json=chunk, headers=A).status_code == 204
    assert c.put("/data/opai-k5", json=chunk, headers=A).status_code == 413  # 10 MB total
    assert c.put("/data/opai-k0", json=chunk, headers=A).status_code == 204  # overwrite doesn't double count


def test_account_delete_wipes_data(c):
    c.put("/data/opai-today-v1", json={"value": {"a": 1}}, headers=A)
    c.put("/data/opai-today-v1", json={"value": {"b": 2}}, headers=B)
    c.delete("/me", headers=A)
    assert c.get("/data", headers=A).json() == {}
    assert c.get("/data", headers=B).json() == {"opai-today-v1": {"b": 2}}
