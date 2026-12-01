/* Syllabus parsing + study content for the Academics page.
   Everything here is rule-based and runs in the browser. The three generate* functions are the seam:
   later, replace their bodies with a call to KARNA / your backend and the page does not change. */

const HEAD = /^\s*(?:unit|module|chapter|section)\s*[-–—:.#]?\s*([ivxl]+|\d+)\s*[:\-–—.)]*\s*(.*)$/i;
const SPLIT = /[,;•·●▪]|\s[-–—]\s|\.\s+|\s\|\s/;
const clean = (s) => s.replace(/\s+/g, ' ').replace(/^[\s\-–—:.•]+|[\s\-–—:.]+$/g, '').trim();
const pieces = (s) => s.split(SPLIT).map(clean).filter((x) => x.length >= 3 && x.length <= 90);
const uniq = (a) => [...new Set(a.map((x) => x.toLowerCase()))].map((l) => a.find((x) => x.toLowerCase() === l));

let uid = 0;
export const newId = () => `u${Date.now().toString(36)}${(uid++).toString(36)}`;

export function parseUnits(text) {
  const lines = text.split(/\r?\n/);
  const units = [];
  let cur = null;
  for (const raw of lines) {
    const m = raw.match(HEAD);
    if (m) {
      const rest = clean(m[2] || '');
      let title = rest; let topics = [];
      if (rest.includes(':')) { const [a, ...b] = rest.split(':'); title = clean(a); topics = pieces(b.join(':')); }
      else if ((rest.match(/,/g) || []).length >= 2) { const p = pieces(rest); title = p[0]; topics = p.slice(1); }
      cur = { id: newId(), title, topics };
      units.push(cur);
    } else if (cur && raw.trim()) {
      cur.topics.push(...pieces(raw));
    }
  }
  if (!units.length) {
    for (const raw of lines) {
      const m = raw.match(/^\s*\d{1,2}[.)]\s+(.{4,90})$/);
      if (m) units.push({ id: newId(), title: clean(m[1]), topics: [] });
    }
  }
  units.forEach((u, i) => {
    u.topics = uniq(u.topics).slice(0, 12);
    if (!u.title) u.title = u.topics.shift() || `Unit ${i + 1}`;
  });
  return units;
}

/* ---------- summary ---------- */
const LEADS = [
  (t) => `Know the definition and purpose of ${t}.`,
  (t) => `Be able to explain how ${t} works, step by step.`,
  (t) => `Remember the main types, parts or properties of ${t}.`,
  (t) => `Practise one worked example or diagram on ${t}.`,
  (t) => `Connect ${t} with the topic before it, and say where it is used.`,
];
export function generateSummary(subject, unit, n) {
  const topics = unit.topics.length ? unit.topics : [unit.title];
  return {
    intro: `Unit ${n} of ${subject || 'this subject'} covers ${unit.title}. It has ${topics.length} ${topics.length === 1 ? 'topic' : 'topics'} to revise.`,
    points: topics.map((t, i) => ({ topic: t, note: LEADS[i % LEADS.length](t) })),
    revise: [
      `Write the definition of each topic in one line.`,
      `Draw one diagram or table for ${topics[0]}.`,
      `Answer the questions on the right without looking, then check the outline.`,
    ],
  };
}

/* ---------- questions + answer outlines ---------- */
const OUT = {
  define: (t) => [['Definition', `State what ${t} is in one or two lines.`], ['Key points', `List three properties or features of ${t}.`], ['Example', `Give one short example of ${t}.`]],
  explain: (t) => [['Introduction', `Define ${t} and say why it matters.`], ['Working', `Describe how ${t} works, step by step.`], ['Types or parts', `Name the main types or components of ${t}.`], ['Pros and limits', `Give two advantages and one limitation.`], ['Example', `Close with a worked example or a neat diagram.`]],
  diff: (a, b) => [['Table', `Draw a two-column table: ${a} on the left, ${b} on the right.`], ['Compare on', `Definition, working, advantages, limitations, use cases.`], ['Conclusion', `One line on when to prefer each.`]],
  use: (t) => [['Scenario', `Pick one real situation where ${t} is used.`], ['Fit', `Show exactly where ${t} appears in it.`], ['Benefit', `Say what it improves and what it costs.`]],
  sum: (u) => [['Overview', `Say what ${u} is about in two lines.`], ['Main ideas', `Cover each topic in one sentence.`], ['Links', `Show how the topics connect.`], ['Takeaway', `Finish with the single most important point.`]],
  why: (u, s) => [['Role', `Explain where ${u} sits inside ${s}.`], ['Needed for', `Name later topics that depend on it.`], ['Example', `Give one example that would fail without it.`]],
};
const MIN = { 2: 3, 5: 8, 10: 18 };

export function generateQuestions(subject, unit, style = 'mixed') {
  const topics = unit.topics.length ? unit.topics : [unit.title];
  const q = [];
  const add = (kind, text, marks, topic, steps) => q.push({ id: `${unit.id}:${q.length}`, kind, text, marks, topic, steps });
  topics.slice(0, 8).forEach((t, i) => {
    add('define', `What is ${t}? Explain with an example.`, 2, t, OUT.define(t));
    add('explain', `Explain ${t} in detail.`, 10, t, OUT.explain(t));
    if (i > 0) add('diff', `Differentiate between ${topics[i - 1]} and ${t}.`, 5, t, OUT.diff(topics[i - 1], t));
    if (i % 2 === 0) add('use', `Where is ${t} used in practice? Give a real-world example.`, 5, t, OUT.use(t));
  });
  add('sum', `Summarise the main ideas of ${unit.title}.`, 10, unit.title, OUT.sum(unit.title));
  add('why', `Why is ${unit.title} important in ${subject || 'this subject'}?`, 5, unit.title, OUT.why(unit.title, subject || 'this subject'));
  const keep = style === 'short' ? (m) => m <= 5 : style === 'long' ? (m) => m >= 5 : () => true;
  return q.filter((x) => keep(x.marks)).slice(0, 14).map((x) => ({ ...x, minutes: MIN[x.marks] }));
}

/* ---------- export ---------- */
export function toMarkdown(subject, units, style) {
  const out = [`# ${subject || 'Study pack'}`, ''];
  units.forEach((u, i) => {
    const s = generateSummary(subject, u, i + 1);
    out.push(`## Unit ${i + 1}: ${u.title}`, '', s.intro, '');
    s.points.forEach((p) => out.push(`- **${p.topic}**: ${p.note}`));
    out.push('', '### Questions', '');
    generateQuestions(subject, u, style).forEach((q, k) => {
      out.push(`${k + 1}. ${q.text} _(${q.marks} marks)_`);
      q.steps.forEach(([a, b]) => out.push(`   - ${a}: ${b}`));
    });
    out.push('');
  });
  return out.join('\n');
}


/* ---------- find ONE subject inside a big multi-subject PDF ----------
   Syllabus books hold dozens of courses. We look for the name (or an acronym like DLCO), then pick the spot that is
   followed by the most "Unit I, II, ..." headings, and cut the window where the NEXT course's Unit I starts. */
const SMALL = new Set(['and', 'of', 'the', 'in', 'to', 'for', 'with', 'a', 'an']);
const ROMAN = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6 };
const UNIT = /\bunit\s*[-\u2010-\u2015:.]?\s*(i{1,3}|iv|vi?|[1-6])\b/gi;

function unitHeads(text) {
  const out = [];
  for (const m of text.matchAll(UNIT)) out.push({ at: m.index, n: ROMAN[m[1].toLowerCase()] || Number(m[1]) });
  return out;
}

export function findSubjectSection(full, query, span = 12000) {
  const raw = query.replace(/\b(subject|course)\b\s*[:-]?/gi, ' ').trim();
  if (!raw || !full) return null;
  const spots = new Set();
  const words = raw.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean);
  if (words.length >= 2 || (words[0] && words[0].length >= 6)) {
    const sep = '[\\s\\-\u2010-\u2015,]+(?:(?:and|&)[\\s,]+)?';
    const re = new RegExp(words.filter((w) => w !== 'and').join(sep), 'gi');
    for (const m of full.matchAll(re)) spots.add(m.index);
  }
  const acr = new Set();
  const compactQ = raw.replace(/[^A-Za-z]/g, '').toUpperCase();
  if (compactQ.length >= 3 && compactQ.length <= 8 && raw.split(/\s+/).every((w) => w.length <= 4)) acr.add(compactQ);
  if (acr.size) {
    let off = 0;
    for (const line of full.split(/\r?\n/)) {
      const t = line.trim();
      if (t.length >= 4 && t.length <= 110) {
        const ini = t.split(/[\s\-\u2010-\u2015&,()]+/).filter((w) => w && !SMALL.has(w.toLowerCase())).map((w) => w[0].toUpperCase()).join('');
        if (acr.has(ini)) spots.add(off + (line.length - line.trimStart().length));
      }
      off += line.length + 1;
    }
  }
  let best = null;
  for (const at of spots) {
    let win = full.slice(at, at + span);
    const heads = unitHeads(win);
    if (!heads.length || heads[0].at > 1500) continue; // the course's own heading sits right above its Unit I; skips the contents table
    let seen = 0; let cut = -1;
    for (const h of heads) {
      if (h.n === 1 && seen > 0) { cut = h.at; break; }
      seen += 1;
    }
    if (cut > 0) { /* drop the next course's title: the one or two lines above its Unit I */
      const l1 = win.lastIndexOf('\n', cut - 1);
      const l2 = l1 > 0 ? win.lastIndexOf('\n', l1 - 1) : -1;
      win = win.slice(0, l2 > 0 ? l2 : Math.max(l1, 0));
    }
    const score = Math.min(5, unitHeads(win).length);
    if (!best || score > best.score) best = { text: win.trim(), score, at };
  }
  return best && best.score >= 1 ? best : null;
}


/* ---------- list every subject in a big PDF, then match what the student typed ---------- */
const TITLE = /^[A-Za-z][A-Za-z &,\-\u2010-\u2015()/.]{4,80}$/;
const NOT_TITLE = /\b(year|sem|semester|b\.?\s?tech|course|objectives?|outcomes?|prerequisites?|credits?|unit|ltpc|syllabus|textbooks?|references?)\b/i;
const initials = (t, keepSmall = false) => t.split(/[\s\-\u2010-\u2015&,()/]+/).filter((w) => w && (keepSmall || !SMALL.has(w.toLowerCase()))).map((w) => w[0].toUpperCase()).join('');
export const titleCase = (t) => (t === t.toUpperCase() ? t.toLowerCase().replace(/(^|[\s(&-])([a-z])/g, (_m, a, b) => a + b.toUpperCase()).replace(/\b(And|Of|The|In|For|To)\b(?!$)/g, (w) => w.toLowerCase()) : t);

/* Each course in a syllabus book starts: TITLE, year/sem line, credits, "Course Objectives". Find the TITLE above every
   "Course Objectives" line, and cut each course where the next one begins. */
export function listSubjects(full, span = 14000) {
  const rows = []; let off = 0;
  for (const l of full.split(/\r?\n/)) { rows.push({ t: l.trim(), at: off }); off += l.length + 1; }
  const starts = [];
  rows.forEach((r, i) => {
    if (!/^course\s+objectives?\b/i.test(r.t)) return;
    let seen = 0;
    for (let k = i - 1; k >= 0 && seen < 7; k -= 1) {
      const t = rows[k].t; if (!t) continue; seen += 1;
      if (TITLE.test(t) && !NOT_TITLE.test(t) && t.split(/\s+/).length <= 10) { starts.push({ title: t.replace(/\s+/g, ' '), at: rows[k].at }); break; }
    }
  });
  const out = [];
  starts.forEach((c, i) => {
    const end = Math.min(c.at + span, starts[i + 1] ? starts[i + 1].at : full.length);
    const text = full.slice(c.at, end).trim();
    const units = unitHeads(text).length;
    if (units >= 1) out.push({ title: titleCase(c.title), text, units });
  });
  const seenT = new Map();
  out.forEach((o) => { const k = o.title.toLowerCase(); if (!seenT.has(k) || seenT.get(k).units < o.units) seenT.set(k, o); });
  return [...seenT.values()];
}

/* "dl co", "DLCO", "digital logic", "3" all find the same course. Returns { hit } or { options } when several fit. */
export function matchSubject(list, query) {
  const raw = query.replace(/\b(subject|course)\b\s*[:-]?/gi, ' ').trim();
  if (!raw || !list.length) return {};
  if (/^\d{1,3}$/.test(raw)) { const c = list[Number(raw) - 1]; return c ? { hit: c } : {}; }
  const low = raw.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const compact = raw.replace(/[^A-Za-z]/g, '').toUpperCase();
  const qWords = low.split(' ').filter((w) => w && w !== 'and');
  const scored = list.map((c) => {
    const t = c.title.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
    const tWords = t.split(' ').filter((w) => w && w !== 'and');
    let sc = 0;
    if (t === low) sc = 100;
    else if (compact.length >= 2 && (initials(c.title) === compact || initials(c.title, true) === compact)) sc = 90;
    else if (t.includes(low) || low.includes(t)) sc = 70;
    else if (qWords.length && qWords.every((w) => tWords.some((x) => x.startsWith(w)))) sc = 60;
    return { c, sc };
  }).filter((x) => x.sc > 0).sort((a, b) => b.sc - a.sc);
  if (!scored.length) return {};
  const top = scored.filter((x) => x.sc === scored[0].sc);
  return top.length === 1 || scored[0].sc >= 90 ? { hit: scored[0].c } : { options: top.slice(0, 6).map((x) => x.c) };
}
