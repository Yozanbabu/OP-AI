import './menu.css';
import './menuTheme.css';
import MenuNav from './MenuNav.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { initTheme } from '../lib/theme.js';

initTheme();

/* Pages that exist so far open for real; the rest stay in demo mode (pill only). */
const LIVE = new Set(['today', 'karna', 'feedback', 'hackathons', 'internship', 'academics', 'resume', 'projects', 'programs']);

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Still up';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function MenuPage() {
  /* The soft light on the background follows the cursor. */
  const follow = (e) => {
    const s = e.currentTarget.style;
    s.setProperty('--px', `${e.clientX}px`);
    s.setProperty('--py', `${e.clientY}px`);
  };

  return (
    <div className="menu-page" onPointerMove={follow}>
      <div className="menu-bg" aria-hidden="true">
        <i /><i /><i />
        <div className="follow" />
        <div className="grain" />
        <div className="vignette" />
      </div>

      <ThemeToggle className="menu-theme" />

      <header className="menu-head">
        <span className="menu-brand"><img src="/assets/opai-logo-96.png" alt="" width="26" height="26" />OPAI</span>
        <h1>{greeting()}. <em>Where to?</em></h1>
        <p>Pick a space, or ask KARNA and approve anything important.</p>
      </header>

      <MenuNav
        initial="today"
        onSelect={(item) => { if (LIVE.has(item.id)) setTimeout(() => window.location.assign(item.href), 380); }}
      />
    </div>
  );
}
