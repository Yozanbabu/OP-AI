import { useEffect, useRef, useState } from 'react';
import '../shared/page.css';
import './karna.css';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { api } from '../lib/api.js';
import { stream } from '../lib/stream.js';
import { initTheme } from '../lib/theme.js';

initTheme();

const normalize = (m) => ({ id: m.id, r: m.role === 'assistant' ? 'ai' : 'me', t: m.content });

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

/* Only app-internal links are clickable; model-generated HTML is never executed. */
const Rich = ({ t }) => t.split(/(\[[^\]]+\]\(\/[^)]+\)|\*\*[^*]+\*\*|`[^`]+`)/g).map((p, i) => {
  const m = p.match(/^\[([^\]]+)\]\((\/[a-z-]+)\)$/);
  if (m && ['/today','/academics','/programs','/hackathons','/projects','/resume','/iit-mail','/menu'].includes(m[2])) return <a key={i} href={m[2]}>{m[1]}</a>;
  if (p.startsWith('**') && p.endsWith('**')) return <strong key={i}>{p.slice(2,-2)}</strong>;
  if (p.startsWith('`') && p.endsWith('`')) return <code key={i}>{p.slice(1,-1)}</code>;
  return p;
});

export default function KarnaPage() {
  const [chats, setChats] = useState([]);
  const [cur, setCur] = useState(null); // id of open chat; null = new chat screen
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(null); // { id, full, shown }
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(null);
  const scroller = useRef(null);
  const ta = useRef(null);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const active = useRef(null);
  const refresh = async () => {
    setLoading(true); setError('');
    try { setChats((await api('/karna/conversations')).map(c => ({ ...c, msgs: [] }))); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { refresh(); return () => active.current?.abort(); }, []);

  const chat = chats.find((c) => c.id === cur);
  const msgs = chat ? chat.msgs : [];

  useEffect(() => { const el = scroller.current; if (el) el.scrollTop = el.scrollHeight; }, [msgs.length, typing?.shown, cur]);

  /* grow the textarea with its content */
  useEffect(() => {
    const el = ta.current; if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [text]);

  const send = async (q) => {
    const v = (q ?? text).trim();
    if (!v || active.current || loading) return;
    if (v.length > 8000) { setError('Message is too long (8,000 characters maximum).'); return; }
    const controller = new AbortController(); active.current = controller;
    let id = cur;
    setText(''); setError('');
    setTyping({ id, question: v, full: '', shown: 0 });
    try {
      if (!id) {
        const c = await api('/karna/conversations', { method: 'POST' });
        id = c.id; setCur(id); setChats(p => [{ ...c, msgs: [] }, ...p]);
        setTyping(p => ({ ...p, id }));
      }
      const result = await stream(`/karna/conversations/${id}/stream`, { content: v }, chunk => {
        setTyping(p => p ? { ...p, full: p.full + chunk, shown: p.shown + chunk.length } : p);
      }, controller.signal);
      const pair = result.messages.map(normalize);
      setChats(p => p.map(c => c.id === id ? { ...c, title: c.title === 'New chat' ? v.slice(0,60) : c.title, msgs: [...c.msgs, ...pair] } : c));
    } catch (e) {
      setText(v); setError(controller.signal.aborted ? 'Reply stopped. Reopen the conversation to check saved messages.' : e.message);
    } finally { active.current = null; setTyping(null); }
  };
  const onKey = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };
  const newChat = () => { if (active.current || loading) return; setCur(null); setText(''); setError(''); setOpen(false); ta.current?.focus(); };
  const pick = async (id) => {
    if (active.current || loading) return;
    setLoading(true); setError(''); setCur(id); setOpen(false);
    try { const rows = await api(`/karna/conversations/${id}/messages`); setChats(p => p.map(c => c.id === id ? { ...c, msgs: rows.map(normalize) } : c)); }
    catch (e) { setError(e.message); setCur(null); }
    finally { setLoading(false); }
  };
  const del = async (id) => {
    if (active.current || loading) return;
    setLoading(true);
    try { await api(`/karna/conversations/${id}`, { method: 'DELETE' }); setChats(p => p.filter(c => c.id !== id)); if (cur === id) setCur(null); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };
  const copy = async (m) => { try { await navigator.clipboard.writeText(m.t); setCopied(m.id); setTimeout(() => setCopied(null), 1400); } catch {} };
  const regen = (i) => { const q = msgs.slice(0, i).reverse().find(x => x.r === 'me'); if (q) send(q.t); };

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
            <h1>{chat ? chat.title : 'New chat'}</h1><span className="kr-status"><i />{loading ? 'Loading' : typing ? 'Generating' : 'AI workspace'}</span>
          </div>

          <div className="kr-scroll" ref={scroller}>
            <div className="kr-col">
              {!chat && !showTyping ? (
                <div className="kr-empty">
                  <h2>What can I help with?</h2>
                  <p>Your AI study and career companion. Ask a question, explore an idea, or plan your next move.</p>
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
                            {i === msgs.length - 1 && !typing && <button type="button" onClick={() => regen(i)}>Ask again</button>}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {showTyping && <div className="kr-msg me"><div className="b-wrap"><div className="b">{typing.question}</div></div></div>}
                  {showTyping && (
                    <div className="kr-msg ai">
                      <span className="kr-av"><Ic>{SPARK}</Ic></span>
                      <div className="b kr-cur">{typing.full ? <Rich t={typing.full} /> : <span className="kr-thinking"><i/><i/><i/> Thinking</span>}</div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="kr-comp">
            {error && <div className="kr-error" role="alert">{error} <button type="button" onClick={() => setError('')}>Dismiss</button></div>}
            <div className="kr-box">
              <textarea ref={ta} rows={1} value={text} placeholder="Message KARNA" aria-label="Message KARNA"
                onChange={(e) => setText(e.target.value)} onKeyDown={onKey} />
              {typing ? <button type="button" className="kr-send" aria-label="Stop reply" onClick={() => active.current?.abort()}><Ic d="M7 7h10v10H7z" /></button> : <button type="button" className="kr-send" aria-label="Send" onClick={() => send()} disabled={!text.trim() || loading}><Ic d="M12 19V5M5 12l7-7 7 7" /></button>}
            </div>
            <p className="kr-fine">Private account history · AI may make mistakes. Verify important information.</p>
          </div>
        </section>
      </div>
    </div>
  );
}
