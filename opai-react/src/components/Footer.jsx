import Brand from './Brand.jsx';
import { FOOTER_COLUMNS } from '../data/content.js';

export default function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="fg">
          <div>
            <Brand />
            <p>The personal operating agent for students. One workspace for study, career and projects.</p>
          </div>
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title}>
              <h4>{col.title}</h4>
              <ul>
                {col.links.map((l) => (
                  <li key={l.label}><a href={l.href}>{l.label}</a></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="legal">
          <span>&copy; 2026 OPAI &middot; Tiru Venkatesh &amp; Himesh</span>
          <span>opai.live</span>
        </div>
      </div>
    </footer>
  );
}
