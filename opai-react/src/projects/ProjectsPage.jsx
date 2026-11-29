import { useEffect, useMemo, useState } from 'react';
import './projects.css';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { initTheme } from '../lib/theme.js';
import { GOALS, LEVELS, STARTERS, STEPS, TIMES, TOOLS, buildPrompt, newProject } from './prompts.js';

initTheme();

const KEY = 'opai-projects-v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

const P = {
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  copy: <><rect x="8" y="8" width="12" height="12" rx="3" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
  out: <><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" /></>,
  chev: <path d="m6 9 6 6 6-6" />,
  lock: <><rect x="5" y="11" width="14" height="9" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  git: <><circle cx="6" cy="6" r="2.5" /><circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="9" r="2.5" /><path d="M6 8.5v7M18 11.5c0 4-12 1-12 4" /></>,
  bulb: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" /></>,
  trash: <><path d="M4 7h16M10 11v6M14 11v6" /><path d="M6 7l1 13h10l1-13M9 7V4h6v3" /></>,
};
const I = ({ k }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[k]}</svg>;

const FEEDS_TO = { plan: 'every later step', db: 'Backend and AI', backend: 'AI, Frontend and Deploy', rag: 'Frontend' };
const OUT_HINT = { plan: 'the feature list and architecture', db: 'the SCHEMA SUMMARY', backend: 'the API CONTRACT', rag: 'the RAG CONTRACT' };

export default function ProjectsPage() {
  const saved = useMemo(load, []);
  const [list, setList] = useState(() => (saved.list?.length ? saved.list : [newProject()]));
  const [cur, setCur] = useState(saved.cur || null);
  const [open, setOpen] = useState('plan');
  const [toast, setToast] = useState('');
  const [del, setDel] = useState(false);

  const p = list.find((x) => x.id === cur) || list[0];

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify({ list, cur: p.id })); } catch { /* storage blocked */ } }, [list, p.id]);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(''), 2400); return () => clearTimeout(t); }, [toast]);
  useEffect(() => { document.title = 'Projects · OPAI'; }, []);

  const upd = (fn) => setList((l) => l.map((x) => {
    if (x.id !== p.id) return x;
    const d = JSON.parse(JSON.stringify(x));
    fn(d);
    return d;
  }));
  const set = (k, v) => upd((d) => { d[k] = v; });

  const steps = STEPS.filter((s) => s.always || p.layers[s.id]?.on);
  const doneN = steps.filter((s) => p.done[s.id]).length;
  const prompts = useMemo(() => Object.fromEntries(steps.map((s) => [s.id, buildPrompt(s.id, p, p.tool)])), [p]); // eslint-disable-line react-hooks/exhaustive-deps

  const copy = async (text, msg) => {
    try { await navigator.clipboard.writeText(text); setToast(msg); } catch { setToast('Copy blocked by the browser. Select the text and copy it.'); }
  };
  const openTool = async (id) => {
    const t = TOOLS[p.tool];
    const text = prompts[id];
    await copy(text, `Prompt copied. Opening ${t.name}. Paste it if it does not fill in.`);
    window.open(t.url(text.length < 5500 ? text : ''), '_blank', 'noopener');
  };
  const addProject = (o) => { const n = newProject(o); setList((l) => [...l, n]); setCur(n.id); setOpen('plan'); setDel(false); };
  const removeProject = () => {
    if (!del) { setDel(true); return; }
    const rest = list.filter((x) => x.id !== p.id);
    if (rest.length) { setList(rest); setCur(rest[0].id); } else { const n = newProject(); setList([n]); setCur(n.id); }
    setDel(false);
  };
  const useStarter = (s) => {
    upd((d) => {
      d.name = s.name; d.idea = s.idea;
      Object.keys(d.layers).forEach((k) => { d.layers[k].on = k === 'rag' ? !!s.on.rag : true; d.layers[k].picks = s.on[k] || []; });
    });
    setToast('Idea loaded. Change anything you like.');
  };
  const pickOpt = (id, o) => upd((d) => { const a = d.layers[id].picks; const i = a.indexOf(o); if (i >= 0) a.splice(i, 1); else a.push(o); });

  return (
    <div className="pj-page">
      <div className="pj-bg" aria-hidden="true"><i /><i /><i /></div>
      <div className="pj-wrap">
        <div className="pj-top">
          <a className="pj-back" href="/menu">&larr; Menu</a>
          <div className="pj-title">Projects<span>Idea to AI prompts, layer by layer</span></div>
          <ThemeToggle />
        </div>

        <div className="pj-hero">
          <div className="pj-hero-l">
            <p className="pj-kicker">Project Studio</p>
            <h1>Turn an idea into a <em>build plan.</em></h1>
            <p className="pj-lede">Write your idea, pick your stack, and OPAI gives you a ready prompt for each layer: database, backend, AI, frontend and deploy. Paste it into Claude, ChatGPT or Gemini.</p>
          </div>
          <div className="pj-art" aria-hidden="true"><img src="/assets/landing/projects.webp" alt="" /></div>
        </div>

        <div className="pj-bar">
          <select aria-label="Choose project" value={p.id} onChange={(e) => { setCur(e.target.value); setDel(false); }}>
            {list.map((x) => <option key={x.id} value={x.id}>{x.name || 'Untitled project'}</option>)}
          </select>
          <button type="button" className="pj-ghost" onClick={() => addProject()}><I k="plus" />New project</button>
          <button type="button" className={`pj-ghost${del ? ' danger' : ''}`} onClick={removeProject}><I k="trash" />{del ? 'Tap again to delete' : 'Delete'}</button>
          {del && <button type="button" className="pj-ghost" onClick={() => setDel(false)}>Cancel</button>}
        </div>

        <div className="pj-two">
          {/* ---------- setup ---------- */}
          <div className="pj-col">
            <section className="pj-card">
              <div className="pj-card-h"><h3>1. Your idea</h3></div>
              <div className="pj-starters">
                <span><I k="bulb" />Not sure what to build? Start from one:</span>
                <div>{STARTERS.map((s) => <button type="button" key={s.name} onClick={() => useStarter(s)}>{s.name}</button>)}</div>
              </div>
              <div className="pj-fg">
                <label className="pj-f wide"><span>Project name</span><input value={p.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Campus Lost and Found" /></label>
                <label className="pj-f wide"><span>What does it do, and for whom?</span><textarea rows={4} value={p.idea} onChange={(e) => set('idea', e.target.value)} placeholder="Two or three lines is enough. If you are stuck, leave it empty and the AI will ask you questions." /></label>
                <label className="pj-f"><span>Your level</span><select value={p.level} onChange={(e) => set('level', e.target.value)}>{LEVELS.map((x) => <option key={x}>{x}</option>)}</select></label>
                <label className="pj-f"><span>Goal</span><select value={p.goal} onChange={(e) => set('goal', e.target.value)}>{GOALS.map((x) => <option key={x}>{x}</option>)}</select></label>
                <label className="pj-f wide"><span>Time you have</span><select value={p.time} onChange={(e) => set('time', e.target.value)}>{TIMES.map((x) => <option key={x}>{x}</option>)}</select></label>
                <label className="pj-f wide"><span>Extra notes (optional)</span><textarea rows={2} value={p.extra} onChange={(e) => set('extra', e.target.value)} placeholder="Must be free to host, needs login, must work on phone..." /></label>
              </div>
            </section>

            <section className="pj-card">
              <div className="pj-card-h"><h3>2. Which AI tool?</h3></div>
              <div className="pj-seg wide3" role="group" aria-label="AI tool">
                {Object.entries(TOOLS).map(([k, t]) => <button type="button" key={k} className={p.tool === k ? 'on' : ''} aria-pressed={p.tool === k} onClick={() => set('tool', k)}>{t.name}</button>)}
              </div>
              <p className="pj-note">Prompts are written in the style each tool follows best: {p.tool === 'claude' ? 'XML tags for Claude.' : p.tool === 'chatgpt' ? 'Markdown headings for ChatGPT.' : 'labelled sections for Gemini.'}</p>
            </section>

            <section className="pj-card">
              <div className="pj-card-h"><h3>3. Tech stack, split by layer</h3></div>
              <p className="pj-note">Tap the tools you want. Leave a layer empty and the AI picks the best fit for you. Switch a layer off if you do not need it.</p>
              {STEPS.filter((s) => !s.always).map((s) => {
                const l = p.layers[s.id];
                return (
                  <div className={`pj-layer${l.on ? '' : ' off'}`} key={s.id}>
                    <div className="pj-layer-h">
                      <div><b>{s.label}</b><small>{s.blurb}</small></div>
                      <label className="pj-switch"><input type="checkbox" checked={l.on} onChange={() => upd((d) => { d.layers[s.id].on = !d.layers[s.id].on; })} aria-label={`Use ${s.label}`} /><i /></label>
                    </div>
                    {l.on && (
                      <>
                        <div className="pj-chips">{s.opts.map((o) => <button type="button" key={o} className={l.picks.includes(o) ? 'on' : ''} aria-pressed={l.picks.includes(o)} onClick={() => pickOpt(s.id, o)}>{o}</button>)}</div>
                        <input value={l.custom} onChange={(e) => upd((d) => { d.layers[s.id].custom = e.target.value; })} placeholder="Something else? Type it, comma separated" aria-label={`Other ${s.label} tools`} />
                      </>
                    )}
                  </div>
                );
              })}
            </section>

            <section className="pj-card pj-gh">
              <div className="pj-card-h"><h3><I k="git" />Import from GitHub</h3><em className="pj-soon">Soon</em></div>
              <p className="pj-note">Paste a repo and OPAI will read its structure and build prompts around your existing code. This needs the backend, so it comes later.</p>
              <div className="pj-ghrow">
                <input value={p.repo} onChange={(e) => set('repo', e.target.value)} placeholder="https://github.com/you/your-repo" aria-label="GitHub repo link" />
                <button type="button" className="pj-ghost" disabled title="Needs the backend"><I k="lock" />Import</button>
              </div>
              <p className="pj-note">For now, a link here is added to your prompts so the AI knows it exists and asks you for the files it needs.</p>
            </section>
          </div>

          {/* ---------- prompts ---------- */}
          <div className="pj-col pj-side">
            <section className="pj-card">
              <div className="pj-card-h"><h3>4. Your prompts, in build order</h3><span className="pj-count">{doneN}/{steps.length} done</span></div>
              <div className="pj-prog"><u style={{ width: `${(doneN / steps.length) * 100}%` }} /></div>
              <p className="pj-note">Do them top to bottom. After each step, paste the key part of the answer into the box, and OPAI adds it to the next prompts so every layer matches.</p>
              <ol className="pj-steps">
                {steps.map((s, i) => {
                  const isOpen = open === s.id;
                  const st = s.always ? [] : [...p.layers[s.id].picks, ...p.layers[s.id].custom.split(',').map((x) => x.trim()).filter(Boolean)];
                  return (
                    <li key={s.id} className={`${isOpen ? 'open' : ''}${p.done[s.id] ? ' done' : ''}`}>
                      <div className="pj-sh">
                        <button type="button" className="pj-tick" role="checkbox" aria-checked={!!p.done[s.id]} aria-label={`Mark ${s.label} done`} onClick={() => upd((d) => { d.done[s.id] = !d.done[s.id]; })}>{p.done[s.id] ? <I k="check" /> : i + 1}</button>
                        <button type="button" className="pj-sbtn" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? '' : s.id)}>
                          <span><b>{s.label}</b><small>{st.length ? st.join(' · ') : s.blurb}</small></span>
                          <I k="chev" />
                        </button>
                      </div>
                      {isOpen && (
                        <div className="pj-sb">
                          <pre className="pj-prompt" tabIndex={0}>{prompts[s.id]}</pre>
                          <div className="pj-actions">
                            <button type="button" className="pj-solid" onClick={() => openTool(s.id)}><I k="out" />Open in {TOOLS[p.tool].name}</button>
                            <button type="button" className="pj-ghost" onClick={() => copy(prompts[s.id], 'Prompt copied')}><I k="copy" />Copy</button>
                          </div>
                          {FEEDS_TO[s.id] && (
                            <label className="pj-f">
                              <span>Paste {OUT_HINT[s.id]} from the answer. It goes into the prompts for {FEEDS_TO[s.id]}.</span>
                              <textarea rows={4} value={p.out[s.id] || ''} onChange={(e) => upd((d) => { d.out[s.id] = e.target.value; })} placeholder="Paste here after you get the AI's answer" />
                            </label>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
              <p className="pj-note">OPAI does not send anything to an AI by itself. You review each prompt and send it yourself. AI-written code can contain mistakes, so test and read it before you ship.</p>
            </section>
          </div>
        </div>
      </div>
      <div className={`pj-toast${toast ? ' show' : ''}`} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}
