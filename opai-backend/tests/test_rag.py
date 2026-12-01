import base64
import json
import io
from app.core import llm, ratelimit
from .test_isolation import c, A, B


def test_knowledge_grounding_and_isolation(c, monkeypatch):
    ratelimit._hits.clear(); prompts=[]
    def fake(prompt, **kw):
        prompts.append(str(prompt)); yield 'Answer [S1]'
    monkeypatch.setattr(llm,'stream',fake)
    a=c.post('/karna/knowledge',headers=A,json={'title':'Networks','text':'The QUASAR protocol uses a blue gateway for authentication.'}).json()
    b=c.post('/karna/knowledge',headers=B,json={'title':'Private','text':'QUASAR uses secret orange gateway.'}).json()
    assert len(c.get('/karna/knowledge',headers=A).json())==1
    assert c.delete('/karna/knowledge/'+b['id'],headers=A).status_code==404
    cid=c.post('/karna/conversations',headers=A).json()['id']
    r=c.post(f'/karna/conversations/{cid}/stream',headers=A,json={'content':'QUASAR gateway?'})
    events=[json.loads(x[6:]) for x in r.text.splitlines() if x.startswith('data: ')]
    assert events[-1]['type']=='done'
    sources=events[-1]['messages'][1]['sources']; assert sources[0]['source_id']==a['id']
    assert 'blue gateway' in prompts[-1] and 'orange gateway' not in prompts[-1]
    assert c.get(f'/karna/conversations/{cid}/messages',headers=A).json()[-1]['sources']==sources
    assert c.delete('/karna/knowledge/'+a['id'],headers=A).status_code==204
    cid2=c.post('/karna/conversations',headers=A).json()['id']
    c.post(f'/karna/conversations/{cid2}/stream',headers=A,json={'content':'QUASAR gateway?'})
    assert 'blue gateway' not in prompts[-1]


def test_memory_opt_in(c,monkeypatch):
    ratelimit._hits.clear(); prompts=[]
    def fake(prompt,**kw):
        prompts.append(str(prompt)); return 'ok'
    monkeypatch.setattr(llm,'complete',fake)
    first=c.post('/karna/conversations',headers=A).json()['id']; second=c.post('/karna/conversations',headers=A).json()['id']; other=c.post('/karna/conversations',headers=B).json()['id']
    for cid,h,t in [(first,A,'Nebula project uses purple database'),(other,B,'Nebula project uses secret red database')]:
        assert c.post(f'/karna/conversations/{cid}/messages',headers=h,json={'content':t}).status_code==201
    c.post(f'/karna/conversations/{second}/messages',headers=A,json={'content':'Nebula project?', 'memory':False})
    assert 'purple database' not in prompts[-1]
    r=c.post(f'/karna/conversations/{second}/messages',headers=A,json={'content':'Nebula project?', 'memory':True})
    assert r.json()[1]['sources'][0]['kind']=='memory'
    assert 'purple database' in prompts[-1] and 'red database' not in prompts[-1]


def test_file_ingest_and_dedup(c):
    ratelimit._hits.clear(); body={'title':'notes.txt','file_base64':base64.b64encode(b'Network packets travel through routers.').decode()}
    r=c.post('/karna/knowledge',headers=A,json=body); assert r.status_code==201
    assert c.post('/karna/knowledge',headers=A,json=body).json()['id']==r.json()['id']
    assert c.post('/karna/knowledge',headers=A,json={**body,'title':'malware.exe'}).status_code==422
    assert c.post('/karna/knowledge',headers=A,json={'title':'blank','text':'  '}).status_code==422
    assert c.get('/karna/knowledge',headers=B).json()==[]
    assert c.delete('/me',headers=A).status_code==204
    assert c.get('/karna/knowledge',headers=A).json()==[]


def test_docx_and_pdf_extract():
    from app.modules.karna.rag import extract, chunk_pages
    from docx import Document
    from reportlab.pdfgen.canvas import Canvas
    doc=Document(); doc.add_paragraph('A private document'); f=io.BytesIO(); doc.save(f)
    assert 'A private document' in extract('a.docx',f.getvalue())[0][1]
    f=io.BytesIO(); pdf=Canvas(f); pdf.drawString(50,700,'Page one evidence'); pdf.showPage(); pdf.drawString(50,700,'Page two evidence'); pdf.save()
    pages=chunk_pages(extract('notes.pdf',f.getvalue())); assert pages[1]['page']==2 and 'Page two evidence' in pages[1]['text']
