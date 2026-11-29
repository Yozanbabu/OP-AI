import { useEffect, useRef, useState } from 'react';
import '../shared/page.css';
import './karna.css';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { initTheme } from '../lib/theme.js';

initTheme();

const KEY = 'opai-karna-v1';
const uid = () => Math.random().toString(36).slice(2, 9);
const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(s) ? s : []; } catch { return []; } };

const Ic = ({ d, children }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d ? <path d={d} /> : children}</svg>
);
const SPARK = <><path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z" /><path d="M19 3v4M21 5h-4" /></>;

const SUGGEST = [
  'What should I work on today?',
  'Which programs can a first year join?',
  'Help me plan revision for my exams',
  'Write a short mail to an IIT professor',
];

/* Placeholder brain. KARNA has no backend yet, so this just points to the right page.
   Replace reply() with a real API call later; the chat UI around it stays the same. */
function reply(q) {
  const t = q.toLowerCase();
  const has = (...w) => w.some((x) => t.includes(x));
  if (has('exam', 'revision', 'syllabus', 'study')) return 'Add your exams on the [Today](/today) page and they appear in your calendar. For a syllabus breakdown and practice questions, open [Academics](/academics).';
  if (has('leetcode', 'dsa', 'coding')) return 'The LeetCode blocks (4 AM, 12 PM, 8 PM) are on the [Today](/today) page. Tick each one when you finish it.';
  if (has('program', 'gsoc', 'sih', 'fellowship', 'imagine')) return 'The [Programs](/programs) page lists GSoC, SIH, Imagine Cup and more, with open dates and whether first years can join.';
  if (has('hackathon')) return 'Upcoming events are on the [Hackathons](/hackathons) page.';
  if (has('resume', 'cv')) return 'Paste your resume into [Resume Lab](/resume) to see what to improve.';
  if (has('mail', 'email', 'professor', 'iit', 'intern')) return 'Use [IIT Mail](/iit-mail) to draft an internship mail. Pick a professor and it fills in a starting point.';
  if (has('project')) return 'Open [Projects](/projects) for ideas and prompts you can build on.';
  if (has('today', 'plan', 'schedule')) return 'Your day lives on the [Today](/today) page: exam schedule, personal calendar and LeetCode blocks, all in one place.';
  return "I'm KARNA, still in early mode. I can't answer open questions yet, but I can point you to the right page: Today, Programs, Academics, Hackathons, Projects, Resume Lab or IIT Mail. Real answers arrive once the backend is connected.";
}

/* [text](/path) -> link */
const Rich = ({ t }) => t.split(/(\[[^\]]+\]\([^)]+\))/g).map((p, i) => {
  const m = p.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
  return m ? <a key={i} href={m[2]}>{m[1]}</a> : p;
});

export default function KarnaPage() {
  const [chats, setChats] = useState(load);
  const [cur, setCur] = useState(null); // id of open chat; null = new chat screen
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(null); // { id, full, shown }
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(null);
  const scroller = useRef(null);
  const ta = useRef(null);

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(chats)); } catch { /* private mode */ } }, [chats]);

  const chat = chats.find((c) => c.id === cur);
  const msgs = chat ? chat.msgs : [];

  useEffect(() => { const el = scroller.current; if (el) el.scrollTop = el.scrollHeight; }, [msgs.length, typing?.shown, cur]);

  /* grow the textarea with its content */
  useEffect(() => {
    const el = ta.current; if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [text]);

  /* typewriter effect for the reply */
  useEffect(() => {
    if (!typing) return undefined;
    if (typing.shown >= typing.full.length) {
      setChats((p) => p.map((c) => (c.id === typing.id ? { ...c, msgs: [...c.msgs, { id: uid(), r: 'ai', t: typing.full }] } : c)));
      setTyping(null);
      return undefined;
    }
    const id = setTimeout(() => setTyping((p) => (p ? { ...p, shown: Math.min(p.full.length, p.shown + 3) } : p)), 16);
    return () => clearTimeout(id);
  }, [typing]);

  const send = (q) => {
    const v = (q ?? text).trim();
    if (!v || typing) return;
    let id = cur;
    const m = { id: uid(), r: 'me', t: v };
    if (!id) {
      id = uid();
      setChats((p) => [{ id, title: v.length > 40 ? `${v.slice(0, 40)}...` : v, msgs: [m] }, ...p]);
      setCur(id);
    } else {
      setChats((p) => p.map((c) => (c.id === id ? { ...c, msgs: [...c.msgs, m] } : c)));
    }
    setText('');
    setTyping({ id, full: reply(v), shown: 0 });
  };

  const onKey = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };
  const newChat = () => { if (typing) return; setCur(null); setText(''); setOpen(false); ta.current?.focus(); };
  const pick = (id) => { if (typing) return; setCur(id); setOpen(false); };
  const del = (id) => { setChats((p) => p.filter((c) => c.id !== id)); if (cur === id) setCur(null); };
  const copy = async (m) => { try { await navigator.clipboard.writeText(m.t); setCopied(m.id); setTimeout(() => setCopied(null), 1400); } catch { /* ignore */ } };
  const regen = (i) => {
    if (typing) return;
    const q = msgs.slice(0, i).reverse().find((x) => x.r === 'me');
    if (!q) return;
    setChats((p) => p.map((c) => (c.id === cur ? { ...c, msgs: c.msgs.slice(0, i) } : c)));
    setTyping({ id: cur, full: reply(q.t), shown: 0 });
  };

  const showTyping = typing && typing.id === cur;

  return (
    <div className="pg-page" style={{ overflow: 'hidden' }}>
      <div className="pg-bg" aria-hidden="true"><i /><i /><i /></div>
      <div className="kr">
        <div className={`kr-scrim${open ? ' open' : ''}`} onClick={() => setOpen(false)} />
        <aside className={`kr-side${open ? ' open' : ''}`} aria-label="Chats">
          <div className="kr-brand"><span>KARNA</span><ThemeToggle /></div>
          <button type="button" className="kr-new" onClick={newChat}><Ic d="M12 5v14M5 12h14" />New chat</button>
          <div className="kr-hist">
            {chats.length > 0 && <h3>Recent</h3>}
            {chats.map((c) => (
              <div key={c.id} className={`kr-chat${c.id === cur ? ' on' : ''}`}>
                <button type="button" className="t" onClick={() => pick(c.id)}>{c.title}</button>
                <button type="button" className="pg-x" aria-label={`Delete chat ${c.title}`} onClick={() => del(c.id)}>&times;</button>
              </div>
            ))}
          </div>
          <div className="kr-foot"><a className="kr-back" href="/menu">&larr; Back to menu</a></div>
        </aside>

        <section className="kr-main">
          <div className="kr-bar">
            <button type="button" className="kr-menu" aria-label="Open chats" onClick={() => setOpen(true)}><Ic d="M4 7h16M4 12h16M4 17h16" /></button>
            <h1>{chat ? chat.title : 'New chat'}</h1>
          </div>

          <div className="kr-scroll" ref={scroller}>
            <div className="kr-col">
              {!chat && !showTyping ? (
                <div className="kr-empty">
                  <h2>What can I help with?</h2>
                  <p>KARNA is in early mode. It can point you to the right page for now; answers come once the backend is connected.</p>
                  <div className="kr-sug">{SUGGEST.map((s) => <button key={s} type="button" onClick={() => send(s)}>{s}</button>)}</div>
                </div>
              ) : (
                <>
                  {msgs.map((m, i) => (
                    <div key={m.id} className={`kr-msg ${m.r}`}>
                      {m.r === 'ai' && <span className="kr-av"><Ic>{SPARK}</Ic></span>}
                      <div className="b-wrap" style={{ flex: m.r === 'ai' ? 1 : undefined, minWidth: 0 }}>
                        <div className="b">{m.r === 'ai' ? <Rich t={m.t} /> : m.t}</div>
                        {m.r === 'ai' && (
                          <div className="kr-acts">
                            <button type="button" onClick={() => copy(m)}>{copied === m.id ? 'Copied' : 'Copy'}</button>
                            {i === msgs.length - 1 && !typing && <button type="button" onClick={() => regen(i)}>Retry</button>}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {showTyping && (
                    <div className="kr-msg ai">
                      <span className="kr-av"><Ic>{SPARK}</Ic></span>
                      <div className="b kr-cur"><Rich t={typing.full.slice(0, typing.shown)} /></div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="kr-comp">
            <div className="kr-box">
              <textarea ref={ta} rows={1} value={text} placeholder="Message KARNA" aria-label="Message KARNA"
                onChange={(e) => setText(e.target.value)} onKeyDown={onKey} />
              <button type="button" className="kr-send" aria-label="Send" onClick={() => send()} disabled={!text.trim() || !!typing}><Ic d="M12 19V5M5 12l7-7 7 7" /></button>
            </div>
            <p className="kr-fine">KARNA is a preview. Replies are scripted until the backend is live.</p>
          </div>
        </section>
      </div>
    </div>
  );
}
