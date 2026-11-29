import { useEffect, useState } from 'react';
import { HERO_LINES } from '../data/content.js';
import { prefersReducedMotion } from '../lib/motion.js';

/* The little "KARNA activity" log: lines type in one by one, then a caret blinks. */
export default function HeroTerminal() {
  const [count, setCount] = useState(0);
  const [caret, setCaret] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setCount(HERO_LINES.length);
      return undefined;
    }
    const timers = HERO_LINES.map((_, i) =>
      setTimeout(() => {
        setCount(i + 1);
        if (i === HERO_LINES.length - 1) setCaret(true);
      }, 900 + i * 1100)
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div className="term" aria-live="off">
      <div className="th">
        <span>KARNA &middot; activity</span>
        <span>Sample</span>
      </div>
      <div>
        {HERO_LINES.slice(0, count).map(([time, text, cls], i, shown) => (
          <div key={time + text}>
            <span style={{ opacity: 0.5 }}>{`[${time}]`}</span> <span className={cls}>&gt;</span> {text}
            {caret && i === shown.length - 1 && <span className="caret" />}
          </div>
        ))}
      </div>
    </div>
  );
}
