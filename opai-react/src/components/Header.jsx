import { useState } from 'react';
import Brand from './Brand.jsx';
import { NAV_LINKS } from '../data/content.js';

export default function Header() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="nav">
      <div className="bar">
        <Brand ariaLabel="OPAI home" />
        <nav className={`links${open ? ' open' : ''}`} id="links" aria-label="Primary">
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={close}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="navr">
          <a className="btn g sm login" href="/login">Log in</a>
          <a className="btn p sm" href="/signup">Get started free</a>
          <button
            className="menu"
            type="button"
            aria-label="Menu"
            aria-expanded={open}
            aria-controls="links"
            onClick={() => setOpen((o) => !o)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
