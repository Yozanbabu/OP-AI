import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../lib/firebase.js';
import './menuNav.css';

/* ---------- icons (inline SVG, no dependency). Classed parts get their own hover animation. ---------- */
const ICONS = {
  sun: (
    <>
      <g className="rays"><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></g>
      <circle cx="12" cy="12" r="4" />
    </>
  ),
  sparkles: (
    <g className="spark">
      <path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z" />
      <path d="M19 3v4M21 5h-4M19 17v4M21 19h-4" />
    </g>
  ),
  calendar: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01" />
    </>
  ),
  briefcase: (
    <>
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </>
  ),
  bolt: <path className="bolt" d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />,
  cap: (
    <>
      <path d="M22 10L12 5 2 10l10 5 10-5z" />
      <path d="M6 12v5c3 3 9 3 12 0v-5" />
    </>
  ),
  folder: <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z" />,
  file: (
    <>
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5z" />
      <path d="M14 2v6h6M8 13h8M8 17h5" />
    </>
  ),
  book: (
    <>
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </>
  ),
  chart: (
    <>
      <path d="M3 3v18h18" />
      <path className="bar" style={{ '--k': 0 }} d="M7 17v-4" />
      <path className="bar" style={{ '--k': 1 }} d="M11 17V9" />
      <path className="bar" style={{ '--k': 2 }} d="M15 17v-6" />
      <path className="bar" style={{ '--k': 3 }} d="M19 17V6" />
    </>
  ),
  feedback: (
    <g className="pen">
      <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.4 2.6a2 2 0 0 1 3 3L12 15l-4 1 1-4z" />
    </g>
  ),
  home: <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  logout: (
    <>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <g className="arrow"><path d="M16 17l5-5-5-5M21 12H9" /></g>
    </>
  ),
};

/* ---------- menu data. Change hrefs here when the other pages are converted. ---------- */
const GROUPS = [
  {
    label: 'Menu',
    items: [
      { id: 'today', label: 'Today', href: '/today', icon: 'sun', ready: true },
      { id: 'karna', label: 'KARNA', href: '/karna', icon: 'sparkles', ready: true },
    ],
  },
  {
    label: 'Work',
    items: [
      { id: 'internship', label: 'IIT Mail', href: '/iit-mail', icon: 'briefcase', ready: true },
      { id: 'hackathons', label: 'Hackathons', href: '/hackathons', icon: 'bolt', ready: true },
      { id: 'programs', label: 'Programs', href: '/programs', icon: 'cap', ready: true },
      { id: 'projects', label: 'Projects', href: '/projects', icon: 'folder', ready: true },
      { id: 'resume', label: 'Resume Lab', href: '/resume', icon: 'file', ready: true },
      { id: 'academics', label: 'Academics', href: '/academics', icon: 'book', ready: true },
    ],
  },
  {
    label: 'More',
    items: [
      { id: 'feedback', label: 'Feedback', href: '/feedback', icon: 'chart', ready: true },
      { id: 'home', label: 'Home page', href: '/', icon: 'home', ready: true },
      { id: 'logout', label: 'Log out', href: '/login?out=1', icon: 'logout', danger: true },
    ],
  },
];

/* Flat list + running index, used for the staggered entrance and arrow-key navigation. */
let n = 0;
const DATA = GROUPS.map((g, gi) => ({ ...g, gi, items: g.items.map((it) => ({ ...it, i: n++ })) }));
const ALL = DATA.flatMap((g) => g.items);

async function logout() {
  try {
    if (auth) await signOut(auth);
  } catch (e) {
    /* ignore: we still leave the app */
  }
  try {
    ['opai_sc_email', 'opai_sc_photo', 'opa_session'].forEach((k) => localStorage.removeItem(k));
  } catch (e) {
    /* storage blocked */
  }
  window.location.replace('/login?out=1');
}

/**
 * Sidebar / mobile menu.
 *  - `initial`  id of the item that starts active
 *  - `onSelect` (item, event) => void. If given, the component does not navigate; you do.
 *  - `navigate` when true and no onSelect, links navigate normally. Default false = demo mode (just animates).
 */
export default function MenuNav({ initial = 'today', onSelect, navigate = false }) {
  const [active, setActive] = useState(initial);
  const [pill, setPill] = useState(null);
  const [ready, setReady] = useState(false);
  const rootRef = useRef(null);
  const refs = useRef({});

  /* The cream pill is one element that glides to whichever item is active (measured, so wrapping rows just work). */
  const measure = useCallback(() => {
    const el = refs.current[active];
    if (!el) return;
    setPill({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
  }, [active]);

  useLayoutEffect(measure, [measure]);

  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true)); // enable glide only after the first placement
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (!rootRef.current || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(rootRef.current);
    document.fonts?.ready?.then(measure);
    return () => ro.disconnect();
  }, [measure]);

  const onClick = (e, item) => {
    if (item.id === 'logout') {
      e.preventDefault();
      logout();
      return;
    }
    if (item.id === 'home') return; // plain link
    if (onSelect) {
      e.preventDefault();
      onSelect(item, e);
    } else if (!navigate) {
      e.preventDefault();
    }
    setActive(item.id);
  };

  /* Cursor spotlight + a gentle 3D tilt toward the pointer. */
  const onPointerMove = (e) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    el.style.setProperty('--mx', `${x}px`);
    el.style.setProperty('--my', `${y}px`);
    el.style.setProperty('--ry', `${(x / r.width - 0.5) * 10}deg`);
    el.style.setProperty('--rx', `${-(y / r.height - 0.5) * 10}deg`);
  };

  const onPointerLeave = (e) => {
    e.currentTarget.style.setProperty('--rx', '0deg');
    e.currentTarget.style.setProperty('--ry', '0deg');
  };

  /* Arrow keys / Home / End move focus; up/down jump to the nearest item in the next row. */
  const onKeyDown = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
    const nodes = ALL.map((it) => refs.current[it.id]).filter(Boolean);
    const cur = nodes.indexOf(document.activeElement);
    if (cur < 0) return;
    let next = cur;
    if (e.key === 'ArrowRight') next = Math.min(cur + 1, nodes.length - 1);
    else if (e.key === 'ArrowLeft') next = Math.max(cur - 1, 0);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = nodes.length - 1;
    else {
      const dir = e.key === 'ArrowDown' ? 1 : -1;
      const c = nodes[cur];
      const cx = c.offsetLeft + c.offsetWidth / 2;
      let best = Infinity;
      nodes.forEach((el, i) => {
        const dy = (el.offsetTop - c.offsetTop) * dir;
        if (dy <= 0) return;
        const score = dy * 1000 + Math.abs(el.offsetLeft + el.offsetWidth / 2 - cx);
        if (score < best) { best = score; next = i; }
      });
    }
    e.preventDefault();
    nodes[next].focus();
  };

  return (
    <nav className="mnav" aria-label="Main menu" ref={rootRef} onKeyDown={onKeyDown}>
      <span
        className={`mnav-pill${ready ? ' ready' : ''}`}
        aria-hidden="true"
        style={pill ? { opacity: 1, width: pill.w, height: pill.h, transform: `translate(${pill.x}px, ${pill.y}px)` } : undefined}
      />
      {DATA.map((g) => (
        <section className="mnav-group" key={g.label} style={{ '--g': g.gi }}>
          <h3 className="mnav-label">{g.label}</h3>
          <div className="mnav-grid">
            {g.items.map((it) => (
              <a
                key={it.id}
                ref={(el) => { refs.current[it.id] = el; }}
                href={it.href}
                data-icon={it.icon}
                className={`mnav-item${active === it.id ? ' is-active' : ''}${it.danger ? ' danger' : ''}`}
                aria-current={active === it.id ? 'page' : undefined}
                style={{ '--i': it.i }}
                onClick={(e) => onClick(e, it)}
                onPointerMove={onPointerMove}
                onPointerLeave={onPointerLeave}
              >
                <span className="mnav-chip">
                  <svg className="mnav-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {ICONS[it.icon]}
                  </svg>
                </span>
                <span className="mnav-text">{it.label}</span>
                {it.ready && (
                  <span className="mnav-ready" title="Ready">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                    <span className="mnav-sr">Ready</span>
                  </span>
                )}
              </a>
            ))}
          </div>
        </section>
      ))}
      <p className="mnav-hint" aria-hidden="true">
        <kbd>&larr;</kbd><kbd>&uarr;</kbd><kbd>&darr;</kbd><kbd>&rarr;</kbd> to move <span>&middot;</span> <kbd>Enter</kbd> to open
      </p>
    </nav>
  );
}
