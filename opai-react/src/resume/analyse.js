import { BUZZ, DEFAULT_VERBS, STRONG_VERBS, TECH, VERB_BY_THEME, WEAK_START } from './models.js';

/* ---------- resume object helpers ---------- */
export const EMPTY = {
  name: '', title: '', email: '', phone: '', location: '', links: '', summary: '',
  edu: [{ school: '', degree: '', dates: '', score: '' }],
  skills: [{ l: 'Languages', v: '' }],
  exp: [], projects: [], extras: '',
};

export const lines = (s) => (s || '').split('\n').map((x) => x.trim()).filter(Boolean);

export function toText(r) {
  const o = [];
  const head = [r.email, r.phone, r.location, r.links].filter(Boolean).join(' | ');
  if (r.name) o.push(r.name);
  if (r.title) o.push(r.title);
  if (head) o.push(head);
  if (r.summary) o.push('', 'SUMMARY', r.summary);
  const edu = r.edu.filter((e) => e.school || e.degree);
  if (edu.length) { o.push('', 'EDUCATION'); edu.forEach((e) => o.push([e.school, e.degree, e.dates, e.score].filter(Boolean).join(' | '))); }
  const sk = r.skills.filter((s) => s.v.trim());
  if (sk.length) { o.push('', 'SKILLS'); sk.forEach((s) => o.push(`${s.l ? `${s.l}: ` : ''}${s.v}`)); }
  const blocks = (title, arr, headOf) => {
    const a = arr.filter((x) => headOf(x) || lines(x.bullets).length);
    if (!a.length) return;
    o.push('', title);
    a.forEach((x) => { o.push(headOf(x)); lines(x.bullets).forEach((b) => o.push(`- ${b}`)); });
  };
  blocks('EXPERIENCE', r.exp, (x) => [x.role, x.org, x.dates].filter(Boolean).join(' | '));
  blocks('PROJECTS', r.projects, (x) => [x.name, x.tech].filter(Boolean).join(' | '));
  const ex = lines(r.extras);
  if (ex.length) { o.push('', 'ACHIEVEMENTS'); ex.forEach((b) => o.push(`- ${b}`)); }
  return o.join('\n');
}

/* ---------- bullet checks ---------- */
const STRONG = new Set(STRONG_VERBS.map((v) => v.toLowerCase()));
const words = (s) => s.trim().split(/\s+/).filter(Boolean);
const firstWord = (s) => (s.trim().match(/^[A-Za-z][A-Za-z'-]*/) || [''])[0];

export function weakStart(text) {
  for (const [re, rep] of WEAK_START) if (re.test(text.trim())) return { re, rep };
  return null;
}

export function fixWeak(text) {
  const w = weakStart(text);
  if (!w) return text;
  const t = text.trim().replace(w.re, w.rep);
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function suggestVerbs(text) {
  for (const [re, verbs] of VERB_BY_THEME) if (re.test(text)) return verbs;
  return DEFAULT_VERBS;
}

export function swapVerb(text, verb) {
  const w = weakStart(text);
  const t = text.trim();
  if (w) return `${verb} ${t.replace(w.re, '')}`;
  const fw = firstWord(t);
  if (fw && !STRONG.has(fw.toLowerCase()) && /^[A-Za-z]/.test(t)) return `${verb} ${t.slice(fw.length).trim()}`;
  return `${verb} ${t.charAt(0).toLowerCase()}${t.slice(1)}`;
}

/* returns [{k:'weak'|'num'|'long'|'short'|'pron'|'buzz'|'verb', msg}] */
export function bulletIssues(text) {
  const t = text.trim();
  const out = [];
  if (!t) return out;
  const n = words(t).length;
  if (weakStart(t)) out.push({ k: 'weak', msg: 'Weak opening. Start with what you did.' });
  else if (!STRONG.has(firstWord(t).toLowerCase())) out.push({ k: 'verb', msg: 'Start with a strong action verb.' });
  if (!/\d/.test(t)) out.push({ k: 'num', msg: 'No number. Add users, % change, time saved, size or team.' });
  if (n > 30) out.push({ k: 'long', msg: `${n} words. Trim to one clear line (under 30).` });
  if (n < 8) out.push({ k: 'short', msg: `Only ${n} words. Add how you did it and the result.` });
  if (/\b(I|my|me|we|our)\b/.test(t)) out.push({ k: 'pron', msg: 'Drop I / my / we. Write it as an action.' });
  const low = t.toLowerCase();
  const b = BUZZ.find((x) => low.includes(x));
  if (b) out.push({ k: 'buzz', msg: `"${b}" is a cliché. Show it with a result instead.` });
  return out;
}

/* ---------- keyword matching ---------- */
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function hasTerm(text, term) {
  const re = new RegExp(`(^|[^a-z0-9+#.])${esc(term.toLowerCase())}(?![a-z0-9+#])`, 'i');
  return re.test(text.toLowerCase());
}

const STOP = new Set('a an the and or of to in for with on at by from as is are be this that we you our your will can their they it its into over per about such who which have has had not but if more most new able etc job role team work working looking experience years year strong good great plus preferred required requirements responsibilities qualifications skills ability including knowledge understanding using use used build building develop developing ensure across within while also may must should would could than then them these those other all any each both one two three get make help'.split(' '));

/* Terms to look for in a job description: known tech terms, plus other repeated words. */
export function jdTerms(jd) {
  const t = (jd || '').trim();
  if (!t) return [];
  const known = TECH.filter((k) => hasTerm(t, k));
  const freq = {};
  (t.toLowerCase().match(/[a-z][a-z+#.-]{2,}/g) || []).forEach((w) => { if (!STOP.has(w)) freq[w] = (freq[w] || 0) + 1; });
  const extra = Object.entries(freq).filter(([w, c]) => c >= 3 && !known.some((k) => k.includes(w))).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([w]) => w);
  return [...new Set([...known, ...extra])];
}

/* ---------- analyse a resume text ---------- */
const SECTION_RE = /^(summary|profile|objective|education|academics?|experience|work experience|professional experience|internships?|projects?|personal projects|technical skills|skills|achievements|awards|certifications?|leadership|extracurriculars?|positions of responsibility)\b[\s:]*$/i;

export function analyse(text, { keywords = [], label = '' } = {}) {
  const raw = (text || '').trim();
  const ls = raw.split('\n').map((l) => l.trim()).filter(Boolean);
  const wc = words(raw).length;
  const bullets = ls.filter((l) => /^[-•*·–▪●]\s*/.test(l)).map((l) => l.replace(/^[-•*·–▪●]\s*/, ''));
  const bl = bullets.length ? bullets : ls.filter((l) => words(l).length >= 7 && !/@/.test(l));
  const heads = ls.filter((l) => l.length < 40 && SECTION_RE.test(l.replace(/[:\s]+$/, ''))).map((l) => l.toLowerCase());
  const hasSec = (re) => heads.some((h) => re.test(h)) || ls.some((l) => l.length < 40 && re.test(l.toLowerCase()) && /^[A-Z][A-Za-z ]+:?$/.test(l));

  const parts = [];
  const find = [];
  const add = (label2, pts, max, notes) => parts.push({ label: label2, pts: Math.round(pts * 10) / 10, max, notes });

  /* contact: 10 */
  const email = /[\w.+-]+@[\w-]+\.[\w.-]+/.test(raw);
  const phone = /(\+?\d[\d\s().-]{8,}\d)/.test(raw);
  const link = /(linkedin\.com|github\.com|portfolio|gitlab\.com|leetcode\.com|codeforces\.com)/i.test(raw);
  const cp = (email ? 4 : 0) + (phone ? 3 : 0) + (link ? 3 : 0);
  add('Contact details', cp, 10);
  if (!email) find.push({ t: 'fix', m: 'Add a professional email address at the top.' });
  if (!phone) find.push({ t: 'fix', m: 'Add a phone number.' });
  if (!link) find.push({ t: 'fix', m: 'Add your GitHub and LinkedIn links.' });
  if (email && phone && link) find.push({ t: 'good', m: 'Email, phone and profile links are all there.' });

  /* sections: 15 */
  const sEdu = hasSec(/education|academic/);
  const sWork = hasSec(/experience|internship|project/);
  const sSkill = hasSec(/skill/);
  add('Core sections', (sEdu ? 5 : 0) + (sWork ? 5 : 0) + (sSkill ? 5 : 0), 15);
  if (!sEdu) find.push({ t: 'fix', m: 'No Education section found.' });
  if (!sWork) find.push({ t: 'fix', m: 'No Experience or Projects section found.' });
  if (!sSkill) find.push({ t: 'fix', m: 'No Skills section found. Recruiters and ATS scan for it.' });

  /* length: 10 */
  let lp = 10;
  if (wc < 150) { lp = 2; find.push({ t: 'fix', m: `Only ${wc} words. The resume looks too thin.` }); }
  else if (wc < 250) { lp = 6; find.push({ t: 'info', m: `${wc} words is short. Add more detail about your projects.` }); }
  else if (wc > 850) { lp = 3; find.push({ t: 'fix', m: `${wc} words will not fit one page. Cut the oldest and weakest points.` }); }
  else if (wc > 700) { lp = 7; find.push({ t: 'info', m: `${wc} words is tight for one page. Check the preview fits.` }); }
  else find.push({ t: 'good', m: `${wc} words is a good length for one page.` });
  add('Length', lp, 10);

  /* verbs: 15 */
  if (bl.length) {
    const strong = bl.filter((b) => STRONG.has(firstWord(b).toLowerCase()) && !weakStart(b));
    const r = strong.length / bl.length;
    add('Action verbs', r * 15, 15, `${strong.length} of ${bl.length} bullets`);
    if (r >= 0.8) find.push({ t: 'good', m: `${strong.length} of ${bl.length} bullets start with a strong verb.` });
    else find.push({ t: 'fix', m: `Only ${strong.length} of ${bl.length} bullets start with a strong verb. Use the Improve tab.` });
  } else {
    add('Action verbs', 0, 15, 'no bullets found');
    find.push({ t: 'fix', m: 'No bullet points found. Write experience and projects as short bullets.' });
  }

  /* numbers: 20 */
  if (bl.length) {
    const num = bl.filter((b) => /\d/.test(b));
    const r = num.length / bl.length;
    add('Results in numbers', Math.min(1, r / 0.6) * 20, 20, `${num.length} of ${bl.length} bullets`);
    if (r >= 0.6) find.push({ t: 'good', m: `${num.length} of ${bl.length} bullets carry a number. That is what recruiters look for.` });
    else find.push({ t: 'fix', m: `Only ${num.length} of ${bl.length} bullets have a number. Aim for at least 60%.` });
  } else add('Results in numbers', 0, 20);

  /* language: 10 */
  const lower = raw.toLowerCase();
  const weak = bl.filter((b) => weakStart(b)).length;
  const pron = bl.filter((b) => /\b(I|my|me)\b/.test(b)).length;
  const buzz = BUZZ.filter((b) => lower.includes(b));
  const lang = Math.max(0, 10 - weak * 2 - pron * 2 - buzz.length * 2);
  add('Clear language', lang, 10);
  if (weak) find.push({ t: 'fix', m: `${weak} bullet${weak > 1 ? 's start' : ' starts'} with a weak phrase like "worked on" or "responsible for".` });
  if (pron) find.push({ t: 'fix', m: `${pron} bullet${pron > 1 ? 's use' : ' uses'} I / my. Remove it.` });
  if (buzz.length) find.push({ t: 'fix', m: `Cliché words found: ${buzz.join(', ')}. Replace with proof.` });
  if (!weak && !pron && !buzz.length && bl.length) find.push({ t: 'good', m: 'The language is clean: no weak openings, pronouns or clichés.' });

  /* keywords: 20 */
  const kws = [...new Set(keywords.map((k) => k.toLowerCase()))];
  const matched = kws.filter((k) => hasTerm(raw, k));
  const missing = kws.filter((k) => !hasTerm(raw, k));
  if (kws.length) {
    add('Keyword match', (matched.length / kws.length) * 20, 20, `${matched.length} of ${kws.length}${label ? ` for ${label}` : ''}`);
    if (matched.length / kws.length >= 0.7) find.push({ t: 'good', m: `Matches ${matched.length} of ${kws.length} target keywords.` });
    else find.push({ t: 'fix', m: `Matches only ${matched.length} of ${kws.length} target keywords. Add the ones you truly know.` });
  }

  const max = parts.reduce((a, p) => a + p.max, 0);
  const got = parts.reduce((a, p) => a + p.pts, 0);
  return { score: Math.round((got / max) * 100), parts, find, matched, missing, stats: { words: wc, bullets: bl.length }, hasTarget: kws.length > 0 };
}
