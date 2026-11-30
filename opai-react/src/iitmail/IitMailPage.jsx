import { useEffect, useMemo, useRef, useState } from 'react';
import './iitmail.css';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { initTheme } from '../lib/theme.js';
import { AREAS, PROFS } from './data.js';
import { api } from '../lib/api.js';

initTheme();

/* ---------- data ---------- */
const LIST = PROFS.map(([id, name, email, inst, area, was, line]) => ({
  id, name, email, inst, area, was: !!was, line,
  ini: name.replace(/^(Prof\.?|Dr\.?)\s+/i, '').split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?',
}));
const BY_ID = Object.fromEntries(LIST.map((p) => [p.id, p]));
const INSTS = [...new Set(LIST.map((p) => p.inst))].sort();
const AREA_N = LIST.reduce((m, p) => ((m[p.area] = (m[p.area] || 0) + 1), m), {});
const EMAILED_N = LIST.filter((p) => p.was).length;

/* Used when a professor has no personal line in the dataset. Editable per professor in the list tab. */
const DEFAULT_LINE = {
  ml: "I am especially interested in machine learning and would love to learn from the research your group is doing.",
  systems: "I am especially interested in computer systems and would love to learn from the research your group is doing.",
  cv: "I am especially interested in computer vision and would love to learn from the research your group is doing.",
  nlp: "I am especially interested in natural language processing and would love to learn from the research your group is doing.",
  data: "I am especially interested in data science and would love to learn from the research your group is doing.",
  robotics: "I am especially interested in robotics and would love to learn from the research your group is doing.",
  other: "I came across your research and would love to learn from the work your group is doing.",
};

const DEF_SENDER = { name: '', college: '', year: '', links: '' };
const DEF_SUBJECT = 'Research internship enquiry — {{sender}}';
const DEF_BODY = `Dear {{name}},

I am {{sender}}, a {{year}} student at {{college}}. {{line}}

I would be grateful for a chance to work with your group as a research intern. I have attached my CV and can share my projects and code on request.

{{links}}

Thank you for your time and consideration.

Warm regards,
{{sender}}
{{college}}`;
const TOKENS = [['name', 'Professor'], ['sender', 'My name'], ['college', 'College'], ['year', 'Year'], ['line', 'Personal line'], ['links', 'Links']];

/* ---------- storage ---------- */
const KEY = 'opai-iitmail-v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

/* ---------- icons ---------- */
const P = {
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  mail: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 8 8 6 8-6" /></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="3" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
  left: <path d="m15 6-6 6 6 6" />,
  right: <path d="m9 6 6 6-6 6" />,
  lock: <><rect x="5" y="11" width="14" height="9" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  list: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
};
const I = ({ k, fill }) => (
  <svg viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[k]}</svg>
);

function Hl({ text, q }) {
  const i = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (i < 0) return text;
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}

/* ---------- compose ---------- */
function fill(tpl, vars) {
  return tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => (vars[k] ?? ''));
}
function build(p, s, subject, body, custom) {
  const vars = {
    name: p.name, sender: s.name || '[Your name]', college: s.college || '[Your college]', year: s.year || '[year]',
    line: (custom[p.id] ?? '').trim() || p.line || DEFAULT_LINE[p.area] || DEFAULT_LINE.other, links: s.links,
  };
  return {
    to: p.email,
    subject: fill(subject, vars).trim(),
    body: fill(body, vars).replace(/\n{3,}/g, '\n\n').trim(),
  };
}

/* ---------- page ---------- */
export default function IitMailPage() {
  const saved = useMemo(load, []);
  const [q, setQ] = useState('');
  const [inst, setInst] = useState('');
  const [area, setArea] = useState('');
  const [hideWas, setHideWas] = useState(true);
  const [sel, setSel] = useState(() => (saved.sel || []).filter((id) => BY_ID[id]));
  const [done, setDone] = useState(() => new Set((saved.done || []).filter((id) => BY_ID[id])));
  const [custom, setCustom] = useState(saved.custom || {});
  const [sender, setSender] = useState({ ...DEF_SENDER, ...(saved.sender || {}) });
  const [subject, setSubject] = useState(saved.subject || DEF_SUBJECT);
  const [body, setBody] = useState(saved.body || DEF_BODY);
  const [tab, setTab] = useState('list');
  const [pi, setPi] = useState(0);
  const [open, setOpen] = useState(false); // mobile drawer
  const [toast, setToast] = useState('');
  const bodyRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify({ sel, done: [...done], custom, sender, subject, body })); } catch { /* private mode */ }
  }, [sel, done, custom, sender, subject, body]);

  useEffect(() => {
    const k = (e) => {
      if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement?.tagName)) { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(''), 2200); return () => clearTimeout(t); }, [toast]);

  const selSet = useMemo(() => new Set(sel), [sel]);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return LIST.filter((p) => (!inst || p.inst === inst) && (!area || p.area === area) && !(hideWas && p.was && !selSet.has(p.id))
      && (!t || `${p.name} ${p.email} ${p.inst} ${AREAS[p.area]} ${p.line}`.toLowerCase().includes(t)));
  }, [q, inst, area, hideWas, selSet]);

  const toggle = (id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const addShown = () => {
    const add = shown.filter((p) => !selSet.has(p.id)).map((p) => p.id);
    if (!add.length) return;
    setSel((s) => [...s, ...add]);
    setToast(`Added ${add.length} to your list`);
  };
  const chosen = sel.map((id) => BY_ID[id]).filter(Boolean);
  const ci = Math.max(0, Math.min(pi, chosen.length - 1));
  const cur = chosen[ci];
  const mail = cur ? build(cur, sender, subject, body, custom) : null;
  const missing = ['name', 'college', 'year'].filter((k) => !sender[k].trim());

  const insert = (tok) => {
    const el = bodyRef.current; const t = `{{${tok}}}`;
    if (!el) { setBody((b) => b + t); return; }
    const a = el.selectionStart ?? body.length; const b = el.selectionEnd ?? a;
    setBody(body.slice(0, a) + t + body.slice(b));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + t.length, a + t.length); });
  };
  const copy = async (text, msg) => {
    try { await navigator.clipboard.writeText(text); setToast(msg); } catch { setToast('Copy blocked by the browser'); }
  };
  const openMail = () => {
    if (!cur || !mail) return;
    window.location.href = `mailto:${mail.to}?subject=${encodeURIComponent(mail.subject)}&body=${encodeURIComponent(mail.body)}`;
    setDone((d) => new Set(d).add(cur.id));
  };
  

  const hasWork = sel.length > 0 || done.size > 0 || Object.values(custom).some((v) => v && v.trim());
  const clearAll = () => {
    if (!hasWork) return;
    if (!window.confirm(`Clear everything? This removes your ${sel.length} selected professors, the "sent" ticks and your personal lines. Your name, college and email template are kept.`)) return;
    setSel([]); setDone(new Set()); setCustom({}); setPi(0); setTab('list');
    setToast('Cleared');
  };

  /* ---------- Gmail (OAuth): send from the user's own account ---------- */
  const [gm, setGm] = useState({ loading: true, connected: false, email: null, configured: true, remaining: null });
  const [sending, setSending] = useState('');
  useEffect(() => {
    api('/gmail/status').then((s) => setGm({ loading: false, connected: s.connected, email: s.email, configured: s.configured, remaining: s.remaining_today }))
      .catch(() => setGm((g) => ({ ...g, loading: false, configured: false })));
    if (new URLSearchParams(window.location.search).get('gmail') === 'connected') { setTab('preview'); setToast('Gmail connected'); window.history.replaceState(null, '', '/iit-mail'); }
  }, []);
  const connectGmail = async () => {
    try { window.location.href = (await api('/gmail/connect')).url; } catch (e) { setToast(e.message); }
  };
  const disconnectGmail = async () => {
    if (!window.confirm('Disconnect Gmail? OPAI will lose permission to send for you.')) return;
    try { await api('/gmail/disconnect', { method: 'DELETE' }); setGm((g) => ({ ...g, connected: false, email: null })); setToast('Gmail disconnected'); } catch (e) { setToast(e.message); }
  };
  const sendOne = async (p) => {
    const m = build(p, sender, subject, body, custom);
    const r = await api('/gmail/send', { method: 'POST', body: { to: m.to, subject: m.subject, body: m.body, from_name: sender.name.trim() || null } });
    setDone((d) => new Set(d).add(p.id));
    setGm((g) => ({ ...g, remaining: r.remaining_today }));
  };
  const sendCurrent = async () => {
    if (!cur || sending || missing.length) return;
    setSending('one');
    try { await sendOne(cur); setToast(`Sent to ${cur.name}`); } catch (e) { setToast(e.message); }
    setSending('');
  };
  const sendAll = async () => {
    const todo = chosen.filter((p) => !done.has(p.id));
    if (!todo.length || sending || missing.length) return;
    if (!window.confirm(`Send ${todo.length} separate emails from ${gm.email}? You cannot undo this. (CV is not attached; mention a link, or reply with it.)`)) return;
    setSending('all');
    let n = 0;
    for (const p of todo) {
      try { await sendOne(p); n += 1; setToast(`Sent ${n} of ${todo.length}`); } catch (e) { setToast(`Stopped after ${n}: ${e.message}`); break; }
      await new Promise((r) => setTimeout(r, 1500));
    }
    setSending('');
  };

  return (
    <div className="im-page">
      <div className="im-bg" aria-hidden="true"><i /><i /><i /></div>
      <div className="im-wrap">
        <div className="im-top">
          <a className="im-back" href="/menu">&larr; Menu</a>
          <div className="im-title">IIT Internship Mail<span>Research internships</span></div>
          <div className="im-tools">
            <button type="button" className="im-listbtn" onClick={() => setOpen(true)} aria-label={`Open your list, ${sel.length} selected`}>
              <I k="list" />{sel.length > 0 && <b>{sel.length}</b>}
            </button>
            <ThemeToggle />
          </div>
        </div>

        <section className="im-hero">
          <div className="im-hero-l">
            <p className="im-kicker">IIT internship mail</p>
            <h1>Write once. <em>Reach the right professors.</em></h1>
            <p className="im-sub">Search {LIST.length} faculty across {INSTS.length} IITs and NITs, add the ones you want, and send each a short email with a line written for their research.</p>
            <ol className="im-steps">
              <li><b>1</b>Add professors</li>
              <li><b>2</b>Write your email</li>
              <li><b>3</b>Preview and send</li>
            </ol>
          </div>
          <div className="im-art" aria-hidden="true">
            <img src="/assets/landing/network.webp" alt="" decoding="async" />
            <span className="im-float a"><b>{LIST.length}</b> professors</span>
            <span className="im-float b"><b>{sel.length}</b> in your list</span>
          </div>
        </section>

        <div className="im-grid">
          {/* ---------- directory ---------- */}
          <section className="im-dir" aria-label="Professor directory">
            <div className="im-bar">
              <label className="im-search">
                <I k="search" />
                <input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, college, area" aria-label="Search professors" />
                {q ? <button type="button" className="im-clear" onClick={() => setQ('')} aria-label="Clear search"><I k="x" /></button> : <kbd>/</kbd>}
              </label>
              <select className="im-select" value={inst} onChange={(e) => setInst(e.target.value)} aria-label="Filter by college">
                <option value="">All colleges</option>
                {INSTS.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div className="im-chips" role="group" aria-label="Research area">
              <button type="button" className={`im-chip${!area ? ' on' : ''}`} aria-pressed={!area} onClick={() => setArea('')}>All</button>
              {Object.keys(AREAS).filter((k) => AREA_N[k]).map((k) => (
                <button type="button" key={k} className={`im-chip a-${k}${area === k ? ' on' : ''}`} aria-pressed={area === k} onClick={() => setArea(area === k ? '' : k)}>
                  {AREAS[k]}<small>{AREA_N[k]}</small>
                </button>
              ))}
            </div>
            <div className="im-meta">
              <span>{shown.length} shown</span>
              <label className="im-check"><input type="checkbox" checked={hideWas} onChange={(e) => setHideWas(e.target.checked)} />Hide already emailed ({EMAILED_N})</label>
              <button type="button" className="im-link" onClick={addShown} disabled={!shown.some((p) => !selSet.has(p.id))}>Add all shown</button>
            </div>

            <ul className="im-rows">
              {shown.map((p) => {
                const on = selSet.has(p.id);
                return (
                  <li key={p.id} className={`im-row a-${p.area}${on ? ' on' : ''}`}>
                    <span className="im-ava" aria-hidden="true">{p.ini}</span>
                    <div className="im-info">
                      <h3><Hl text={p.name} q={q.trim()} /></h3>
                      <p><Hl text={p.inst} q={q.trim()} /> <i>&middot;</i> <span className="im-ar">{AREAS[p.area]}</span></p>
                      <p className="im-em"><Hl text={p.email} q={q.trim()} /></p>
                      {(p.was || p.line) && (
                        <div className="im-tags">
                          {p.line && <span className="im-tag ok">Personal line</span>}
                          {p.was && <span className="im-tag warn">Emailed before</span>}
                        </div>
                      )}
                    </div>
                    <button type="button" className="im-add" onClick={() => toggle(p.id)} aria-pressed={on} aria-label={`${on ? 'Remove' : 'Add'} ${p.name}`}>
                      <I k={on ? 'check' : 'plus'} /><span>{on ? 'Added' : 'Add'}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {!shown.length && (
              <div className="im-empty">
                <b>No professor matches.</b>
                <span>Try a shorter search{hideWas ? ', or show the ones you already emailed' : ''}.</span>
                {(q || inst || area) && <button type="button" className="im-ghost" onClick={() => { setQ(''); setInst(''); setArea(''); }}>Clear filters</button>}
              </div>
            )}
          </section>

          {/* ---------- your list / write / preview ---------- */}
          <div className={`im-scrim${open ? ' show' : ''}`} onClick={() => setOpen(false)} />
          <aside className={`im-panel${open ? ' open' : ''}`} aria-label="Your email">
            <div className="im-ph">
              <div className="im-tabs" role="tablist">
                {[['list', `List${sel.length ? ` (${sel.length})` : ''}`], ['write', 'Write'], ['preview', 'Preview']].map(([k, l]) => (
                  <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
                ))}
              </div>
              <button type="button" className="im-close" onClick={() => setOpen(false)} aria-label="Close panel"><I k="x" /></button>
            </div>

            <div className="im-pb">
              {tab === 'list' && (
                chosen.length === 0 ? (
                  <div className="im-empty small"><b>Your list is empty.</b><span>Press Add on a professor to put them here.</span></div>
                ) : (
                  <>
                    <ul className="im-sel">
                      {chosen.map((p) => (
                        <li key={p.id} className={done.has(p.id) ? 'done' : ''}>
                          <div className="im-sel-h">
                            <span className={`im-ava a-${p.area}`} aria-hidden="true">{done.has(p.id) ? <I k="check" /> : p.ini}</span>
                            <div><h4>{p.name}</h4><p>{p.inst}</p></div>
                            <button type="button" className="im-x" onClick={() => toggle(p.id)} aria-label={`Remove ${p.name}`}><I k="x" /></button>
                          </div>
                          <label className="im-line">
                            <span>Personal line</span>
                            <textarea rows={2} value={custom[p.id] ?? ''} placeholder={p.line || DEFAULT_LINE[p.area] || DEFAULT_LINE.other}
                              onChange={(e) => setCustom((c) => ({ ...c, [p.id]: e.target.value }))} />
                          </label>
                        </li>
                      ))}
                    </ul>
                    <div className="im-row-btns">
                      <button type="button" className="im-ghost" onClick={() => copy(chosen.map((p) => p.email).join(', '), `Copied ${chosen.length} emails`)}><I k="copy" />Copy emails</button>
                      <button type="button" className="im-ghost im-danger" onClick={clearAll}>Clear all</button>
                      <button type="button" className="im-solid" onClick={() => setTab('write')}>Next: write</button>
                    </div>
                  </>
                )
              )}

              {tab === 'write' && (
                <div className="im-form">
                  <p className="im-hint">Saved in this browser. Fill these once.</p>
                  <div className="im-two">
                    <label>Your name<input value={sender.name} onChange={(e) => setSender({ ...sender, name: e.target.value })} placeholder="Full name" autoComplete="name" /></label>
                    <label>Year<input value={sender.year} onChange={(e) => setSender({ ...sender, year: e.target.value })} placeholder="e.g. 2nd year B.Tech" /></label>
                  </div>
                  <label>College<input value={sender.college} onChange={(e) => setSender({ ...sender, college: e.target.value })} placeholder="College, branch" /></label>
                  <label>Links <small>(optional)</small><input value={sender.links} onChange={(e) => setSender({ ...sender, links: e.target.value })} placeholder="GitHub / LinkedIn / portfolio" /></label>
                  <label>Subject<input value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
                  <label>Email
                    <textarea ref={bodyRef} rows={12} value={body} onChange={(e) => setBody(e.target.value)} spellCheck />
                  </label>
                  <div className="im-toks" role="group" aria-label="Insert a field">
                    {TOKENS.map(([k, l]) => <button type="button" key={k} onClick={() => insert(k)}>{l}</button>)}
                  </div>
                  <div className="im-row-btns">
                    <button type="button" className="im-ghost" onClick={() => { setSubject(DEF_SUBJECT); setBody(DEF_BODY); }}>Reset template</button>
                    <button type="button" className="im-solid" onClick={() => setTab('preview')}>Next: preview</button>
                  </div>
                </div>
              )}

              {tab === 'preview' && (
                !cur ? (
                  <div className="im-empty small"><b>Nothing to preview.</b><span>Add a professor first.</span><button type="button" className="im-ghost" onClick={() => setTab('list')}>Go to list</button></div>
                ) : (
                  <div className="im-prev">
                    <div className="im-pager">
                      <button type="button" onClick={() => setPi(ci - 1)} disabled={ci <= 0} aria-label="Previous"><I k="left" /></button>
                      <span>{ci + 1} of {chosen.length}{done.has(cur.id) ? ' · sent/opened' : ''}</span>
                      <button type="button" onClick={() => setPi(ci + 1)} disabled={ci >= chosen.length - 1} aria-label="Next"><I k="right" /></button>
                    </div>
                    {missing.length > 0 && (
                      <p className="im-warn">Fill in your {missing.map((m) => ({ name: 'name', college: 'college', year: 'year' }[m])).join(', ')} in <button type="button" onClick={() => setTab('write')}>Write</button> first.</p>
                    )}
                    <div className="im-mail">
                      <dl><dt>To</dt><dd>{mail.to}</dd><dt>Subject</dt><dd>{mail.subject}</dd></dl>
                      <pre>{mail.body}</pre>
                    </div>
                    <div className="im-row-btns">
                      <button type="button" className="im-ghost" onClick={() => copy(`To: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.body}`, 'Email copied')}><I k="copy" />Copy</button>
                      <button type="button" className="im-solid" onClick={openMail}><I k="mail" />Open in mail app</button>
                    </div>
                    {gm.configured && !gm.loading && !gm.connected && (
                      <button type="button" className="im-gmail" onClick={connectGmail}><I k="mail" /> Connect Gmail to send from your account</button>
                    )}
                    {gm.connected && (
                      <div className="im-gm">
                        <p className="im-hint">Sending as <b>{gm.email}</b>{gm.remaining != null ? ` · ${gm.remaining} left today` : ''} · <button type="button" className="im-link" onClick={disconnectGmail}>Disconnect</button></p>
                        <div className="im-row-btns">
                          <button type="button" className="im-ghost" disabled={!!sending || missing.length > 0 || done.has(cur.id)} onClick={sendCurrent}>{sending === 'one' ? 'Sending\u2026' : done.has(cur.id) ? 'Already sent' : 'Send this one'}</button>
                          <button type="button" className="im-solid" disabled={!!sending || missing.length > 0 || chosen.every((p) => done.has(p.id))} onClick={sendAll}>{sending === 'all' ? 'Sending\u2026' : `Send all ${chosen.filter((p) => !done.has(p.id)).length}`}</button>
                        </div>
                      </div>
                    )}
                    <p className="im-hint">Gmail sending only asks permission to send mail (it cannot read your inbox). CV is not attached automatically.</p>
                  </div>
                )
              )}
            </div>
          </aside>
        </div>
      </div>
      <div className={`im-toast${toast ? ' show' : ''}`} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}
