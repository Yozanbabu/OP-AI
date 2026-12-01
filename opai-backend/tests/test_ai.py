import json
from app.core import llm, ratelimit
from app.core.config import get_settings
from .test_isolation import c, A, B  # reuse two-account fixture


def test_stream_persists_only_owner_and_context(c, monkeypatch):
    ratelimit._hits.clear()
    prompts = []
    def fake(prompt, **kwargs):
        prompts.append(prompt)
        yield 'Hello '
        yield 'student'
    monkeypatch.setattr(llm, 'stream', fake)
    cid = c.post('/karna/conversations', headers=A).json()['id']
    other = c.post('/karna/conversations', headers=B).json()['id']
    assert c.post(f'/karna/conversations/{other}/stream', headers=B, json={'content':'B secret'}).status_code == 200
    r = c.post(f'/karna/conversations/{cid}/stream', headers=A, json={'content':'A question'})
    events = [json.loads(x[6:]) for x in r.text.splitlines() if x.startswith('data: ')]
    assert [e['type'] for e in events] == ['delta','delta','done']
    assert events[-1]['messages'][1]['content'] == 'Hello student'
    assert c.post(f'/karna/conversations/{cid}/stream', headers=B, json={'content':'steal'}).status_code == 404
    assert c.post(f'/karna/conversations/{cid}/stream', headers=A, json={'content':'follow up'}).status_code == 200
    assert 'A question' in str(prompts[-1]) and 'B secret' not in str(prompts[-1])
    assert len(c.get(f'/karna/conversations/{cid}/messages', headers=A).json()) == 4


def test_stream_failure_is_not_persisted(c, monkeypatch):
    ratelimit._hits.clear()
    def fake(prompt, **kwargs):
        yield 'partial'
        raise llm.AIUnavailable('Interrupted')
    monkeypatch.setattr(llm, 'stream', fake)
    cid = c.post('/karna/conversations', headers=A).json()['id']
    r = c.post(f'/karna/conversations/{cid}/stream', headers=A, json={'content':'question'})
    assert '"type": "error"' in r.text and '"type": "done"' not in r.text
    assert c.get(f'/karna/conversations/{cid}/messages', headers=A).json() == []


def test_study_pack_and_validation(c, monkeypatch):
    ratelimit._hits.clear()
    pack = {'summary':{'intro':'CPU schedules tasks','points':[{'topic':'CPU','note':'Schedules tasks'}],'revise':['Review']},'questions':[{'text':'Explain CPU','marks':5,'topic':'CPU','steps':[['Definition','Central processing unit']]}]}
    monkeypatch.setattr(llm, 'complete', lambda *a, **kw: json.dumps(pack))
    payload = {'subject':'OS','unit':{'title':'CPU','topics':['Scheduling']},'style':'short'}
    assert c.post('/academics/ai/study-pack', headers=A, json=payload).json() == pack
    monkeypatch.setattr(llm, 'complete', lambda *a, **kw: 'not JSON')
    assert c.post('/academics/ai/study-pack', headers=A, json=payload).status_code == 502
    assert c.post('/academics/ai/study-pack', headers=A, json={**payload,'style':'invalid'}).status_code == 422


def test_ai_rate_limit_is_per_user(c, monkeypatch):
    ratelimit._hits.clear()
    monkeypatch.setattr(get_settings(), 'ai_per_minute', 1)
    monkeypatch.setattr(llm, 'complete', lambda *a, **kw: '{"subject":"OS","units":[]}')
    payload = {'text':'Unit 1: CPU scheduling, processes and threads.'}
    assert c.post('/academics/ai/parse', headers=A, json=payload).status_code == 200
    assert c.post('/academics/ai/parse', headers=A, json=payload).status_code == 429
    assert c.post('/academics/ai/parse', headers=B, json=payload).status_code == 200
    ratelimit._hits.clear()


def test_model_answer_stream_validates_and_streams(c, monkeypatch):
    ratelimit._hits.clear()
    seen = []
    def fake(prompt, **kwargs):
        seen.append(prompt)
        yield 'Round '
        yield 'Robin'
    monkeypatch.setattr(llm, 'stream', fake)
    body = {'subject': 'OS', 'unit': {'title': 'CPU', 'topics': ['Scheduling']}, 'style': 'mixed', 'question': 'Explain Round Robin.', 'marks': 10}
    r = c.post('/academics/ai/answer/stream', headers=A, json=body)
    events = [json.loads(x[6:]) for x in r.text.splitlines() if x.startswith('data: ')]
    assert [e['type'] for e in events] == ['delta', 'delta', 'done'] and ''.join(e.get('text', '') for e in events) == 'Round Robin'
    assert '350 words' in seen[0][0]['content']
    assert c.post('/academics/ai/answer/stream', headers=A, json={**body, 'marks': 7}).status_code == 422
    assert c.post('/academics/ai/answer/stream', headers=A, json={**body, 'question': 'x'}).status_code == 422
    ratelimit._hits.clear()


def test_model_answer_failure_emits_error_not_done(c, monkeypatch):
    ratelimit._hits.clear()
    def fake(prompt, **kwargs):
        raise llm.AIUnavailable('down')
        yield
    monkeypatch.setattr(llm, 'stream', fake)
    body = {'subject': 'OS', 'unit': {'title': 'CPU', 'topics': []}, 'question': 'Explain paging', 'marks': 5}
    r = c.post('/academics/ai/answer/stream', headers=A, json=body)
    assert '"type": "error"' in r.text and '"type": "done"' not in r.text
    ratelimit._hits.clear()


def test_parse_splits_giant_topic_lines(c, monkeypatch):
    ratelimit._hits.clear()
    line = 'Propositional Calculus: Statements and Notations, Connectives, Well Formed Formulas, Truth Tables, Tautologies, Equivalence of Formulas, Duality Law, Normal Forms'
    monkeypatch.setattr(llm, 'complete', lambda *a, **kw: json.dumps({'subject': 'DLCO', 'units': [{'title': 'Logic', 'topics': [line, 'Short topic']}]}))
    r = c.post('/academics/ai/parse', headers=A, json={'text': 'Unit 1: Logic. ' * 6}).json()
    t = r['units'][0]['topics']
    assert len(t) > 5 and max(map(len, t)) < 90 and 'Truth Tables' in t and 'Short topic' in t
    ratelimit._hits.clear()
