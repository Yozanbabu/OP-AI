import { memo, useMemo, useState } from 'react';
import { LINKS, parseMarkdown } from './markdown.js';
import './markdown.css';

/* Inline: `code`, **bold**, *italic*, [text](/internal-page), <br>. Only closed pairs match, so half-streamed
   text shows as plain characters until its closing mark arrives. Anything else is rendered as TEXT by React. */
const TOKEN = /(`[^`\n]+`|\*\*[^*\n]+?\*\*|\[[^\]\n]+\]\([^)\s]+\)|\*[^*\s][^*\n]*\*|<br\s*\/?>)/i;

function inline(s, k = '') {
  return s.split(TOKEN).map((p, i) => {
    if (!p) return null;
    const key = `${k}${i}`;
    let m;
    if (/^<br\s*\/?>$/i.test(p)) return <br key={key} />;
    if (p.length > 2 && p.startsWith('`') && p.endsWith('`')) return <code key={key}>{p.slice(1, -1)}</code>;
    if ((m = p.match(/^\*\*([^*\n]+?)\*\*$/))) return <strong key={key}>{inline(m[1], `${key}.`)}</strong>;
    if ((m = p.match(/^\[([^\]\n]+)\]\(([^)\s]+)\)$/))) {
      return LINKS.has(m[2]) ? <a key={key} href={m[2]}>{m[1]}</a> : <span key={key}>{m[1]}</span>;
    }
    if ((m = p.match(/^\*([^*\s][^*\n]*)\*$/))) return <em key={key}>{inline(m[1], `${key}.`)}</em>;
    return p;
  });
}

/* a soft line break inside a paragraph is kept as a real break */
const withBreaks = (text) => text.split('\n').flatMap((l, i) => (i ? [<br key={`b${i}`} />, ...inline(l, `l${i}-`)] : inline(l, 'l0-')));

function CodeBlock({ lang, text }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1400); } catch { /* clipboard blocked */ }
  };
  return (
    <figure className="md-code">
      <figcaption><span>{lang || 'code'}</span><button type="button" onClick={copy}>{done ? 'Copied' : 'Copy'}</button></figcaption>
      <pre><code>{text}</code></pre>
    </figure>
  );
}

function List({ items, ordered, start }) {
  const Tag = ordered ? 'ol' : 'ul';
  return (
    <Tag className={`md-list ${ordered ? 'md-ol' : 'md-ul'}`} style={ordered && start > 1 ? { counterReset: `md ${start - 1}` } : undefined}>
      {items.map((it, i) => (
        <li key={i}>
          {inline(it.text.replace(/\n/g, ' '))}
          {it.kids.length > 0 && <List items={it.kids} ordered={it.kids[0].ordered} start={it.kids[0].num || 1} />}
        </li>
      ))}
    </Tag>
  );
}

function Block({ b }) {
  const co = b.callout ? ' md-callout' : '';
  switch (b.t) {
    case 'h': return <div className={`md-h md-h${b.level}`} role="heading" aria-level={b.level + 2}>{inline(b.text)}</div>;
    case 'p': return <p className={`md-p${co}`}>{withBreaks(b.text)}</p>;
    case 'list': return co ? <div className="md-callout"><List {...b} /></div> : <List {...b} />;
    case 'quote': return <blockquote className="md-quote">{withBreaks(b.text)}</blockquote>;
    case 'hr': return <hr className="md-hr" />;
    case 'code': return <CodeBlock lang={b.lang} text={b.text} />;
    case 'table': return (
      <div className="md-tablewrap" tabIndex={0} role="region" aria-label="Table">
        <table className="md-table">
          <thead><tr>{b.head.map((c, i) => <th key={i} style={b.align[i] ? { textAlign: b.align[i] } : undefined}>{inline(c)}</th>)}</tr></thead>
          <tbody>{b.rows.map((r, ri) => <tr key={ri}>{r.map((c, i) => <td key={i} style={b.align[i] ? { textAlign: b.align[i] } : undefined}>{inline(c)}</td>)}</tr>)}</tbody>
        </table>
      </div>
    );
    default: return null;
  }
}

function Markdown({ t }) {
  const blocks = useMemo(() => parseMarkdown(t), [t]);
  return <div className="md">{blocks.map((b, i) => <Block key={i} b={b} />)}</div>;
}

export default memo(Markdown);
