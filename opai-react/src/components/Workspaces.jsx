import { useCallback, useEffect, useRef, useState } from 'react';
import Reveal from './Reveal.jsx';
import { SLIDES } from '../data/content.js';
import { prefersReducedMotion } from '../lib/motion.js';

const N = SLIDES.length;
const DUR = 6000; // ms each slide stays up in auto mode
const pad = (n) => String(n).padStart(2, '0');

/* x-position of a slide's left edge inside the scroller's scrollable area.
   Uses bounding rects so it is correct no matter which ancestor is the offsetParent. */
function slideLeft(vp, slide) {
  return slide.getBoundingClientRect().left - vp.getBoundingClientRect().left + vp.scrollLeft;
}

function Panel({ panel }) {
  return (
    <div className="panel">
      <div className="ph">
        <span className="lbl">{panel.label}</span>
        <span className="tagpill"><i />Sample</span>
      </div>

      {panel.stats && (
        <div className="stats">
          {panel.stats.map(([value, label]) => (
            <div key={label}>
              <b>{value}</b>
              <span>{label}</span>
            </div>
          ))}
        </div>
      )}

      {panel.rows && (
        <div className="rows">
          {panel.rows.map(([label, value]) => (
            <div key={label}>
              <span>{label}</span>
              <b>{value}</b>
            </div>
          ))}
        </div>
      )}

      {panel.meter != null && (
        <div className="meter"><i style={{ width: `${panel.meter}%` }} /></div>
      )}

      <p className="note">{panel.note}</p>
    </div>
  );
}

export default function Workspaces() {
  const [cur, setCur] = useState(0);
  const [auto, setAuto] = useState(true);

  const vpRef = useRef(null);
  const slideRefs = useRef([]);
  const barRef = useRef(null);
  const scrollTimer = useRef(null);

  /* Mutable mirrors read by the animation loop and event handlers (avoid stale closures). */
  const curRef = useRef(0);
  const autoRef = useRef(true);
  const hoverRef = useRef(false);
  const visRef = useRef(true);
  const t0Ref = useRef(0);

  const setActive = useCallback((i) => {
    curRef.current = i;
    setCur(i);
    t0Ref.current = performance.now();
  }, []);

  const go = useCallback(
    (target, smooth = true) => {
      const i = (target + N) % N;
      const vp = vpRef.current;
      const slide = slideRefs.current[i];
      if (!vp || !slide) return;
      const left = slideLeft(vp, slide) - (vp.clientWidth - slide.clientWidth) / 2;
      vp.scrollTo({ left, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' });
      setActive(i);
    },
    [setActive]
  );

  /* Auto-advance + progress bar. The bar is driven imperatively so React doesn't re-render every frame. */
  useEffect(() => {
    const reduce = prefersReducedMotion();
    t0Ref.current = performance.now();
    let raf;
    const tick = (now) => {
      const bar = barRef.current;
      if (bar) {
        if (autoRef.current && !hoverRef.current && visRef.current && !reduce) {
          const p = Math.min(1, Math.max(0, (now - t0Ref.current) / DUR));
          bar.style.width = `${p * 100}%`;
          if (p >= 1) go(curRef.current + 1);
        } else if (reduce || !autoRef.current) {
          bar.style.width = '0%';
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [go]);

  /* Only run the timer while the carousel is on screen. */
  useEffect(() => {
    const vp = vpRef.current;
    if (!vp || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        visRef.current = entries[0].isIntersecting;
        t0Ref.current = performance.now();
      },
      { threshold: 0.25 }
    );
    io.observe(vp);
    return () => io.disconnect();
  }, []);

  /* Keep the active slide centred when the layout changes. */
  useEffect(() => {
    const onResize = () => go(curRef.current, false);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [go]);

  useEffect(() => () => clearTimeout(scrollTimer.current), []);

  /* Sync the active slide while the visitor drags / swipes / scrolls the track. */
  const onScroll = () => {
    clearTimeout(scrollTimer.current);
    scrollTimer.current = setTimeout(() => {
      const vp = vpRef.current;
      if (!vp) return;
      const centre = vp.scrollLeft + vp.clientWidth / 2;
      let best = 0;
      let bestDist = Infinity;
      slideRefs.current.forEach((slide, k) => {
        if (!slide) return;
        const d = Math.abs(slideLeft(vp, slide) + slide.clientWidth / 2 - centre);
        if (d < bestDist) {
          bestDist = d;
          best = k;
        }
      });
      if (best !== curRef.current) setActive(best);
    }, 90);
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(curRef.current + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(curRef.current - 1);
    }
  };

  const pause = () => { hoverRef.current = true; };
  const resume = () => {
    hoverRef.current = false;
    t0Ref.current = performance.now();
  };

  const toggleAuto = () => {
    const next = !autoRef.current;
    autoRef.current = next;
    setAuto(next);
    t0Ref.current = performance.now();
  };

  return (
    <section id="workspaces">
      <div className="wrap">
        <div className="sh">
          <Reveal>
            <span className="lbl eyebrow">One workspace &middot; Ten tools</span>
            <h2>Ten tools. <em>One memory.</em></h2>
          </Reveal>
          <Reveal as="p">
            Separate apps forget each other. In OPAI your exams, projects, internships and notes all
            feed the same plan, so there is no switching and no re-explaining.
          </Reveal>
        </div>

        <div className="pills" role="tablist" aria-label="Choose a workspace">
          {SLIDES.map((s, i) => (
            <button
              key={s.name}
              className={`pill${i === cur ? ' on' : ''}`}
              style={{ '--ac': s.ac, '--as': s.as }}
              type="button"
              role="tab"
              aria-selected={i === cur}
              onClick={() => go(i)}
            >
              <span className="lbl">{`${pad(i + 1)} / ${s.cat}`}</span>
              <span className="nm">{s.name}</span>
            </button>
          ))}
        </div>

        <div className="cbar">
          <div className="cinfo">
            <span className="lbl">{`Slide ${pad(cur + 1)} / ${N}`}</span>
            <strong>{SLIDES[cur].name}</strong>
          </div>
          <div className="ctrl">
            <button className="sq pp" type="button" aria-pressed={auto} onClick={toggleAuto}>
              {auto ? 'Auto \u00b7 6s' : 'Paused'}
            </button>
            <button className="sq" type="button" aria-label="Previous slide" onClick={() => go(curRef.current - 1)}>
              &larr;
            </button>
            <button className="sq" type="button" aria-label="Next slide" onClick={() => go(curRef.current + 1)}>
              &rarr;
            </button>
          </div>
        </div>

        <div className="timer" aria-hidden="true"><i ref={barRef} /></div>

        <div
          className="viewport"
          ref={vpRef}
          tabIndex={0}
          role="region"
          aria-label="Workspace showcase"
          onScroll={onScroll}
          onKeyDown={onKeyDown}
          onMouseEnter={pause}
          onMouseLeave={resume}
          onFocus={pause}
          onBlur={resume}
        >
          {SLIDES.map((s, i) => (
            <article
              key={s.name}
              ref={(el) => { slideRefs.current[i] = el; }}
              className={`slide${i === cur ? ' on' : ''}`}
              style={{ '--ac': s.ac, '--as': s.as }}
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${N}`}
              onClick={() => { if (i !== curRef.current) go(i); }}
            >
              <div className="sc">
                <div className="stext">
                  <span className="kick"><i />{`Feature ${pad(i + 1)} \u00b7 ${s.kick}`}</span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                  <Panel panel={s.panel} />
                </div>
                <figure className="simg">
                  <img src={s.img} alt={s.alt} loading="lazy" decoding="async" />
                </figure>
              </div>
            </article>
          ))}
        </div>

        <div className="dots">
          {SLIDES.map((s, i) => (
            <button
              key={s.name}
              className={`dot${i === cur ? ' on' : ''}`}
              type="button"
              aria-label={`Go to slide ${i + 1}`}
              onClick={() => go(i)}
            />
          ))}
        </div>

        <p className="hint">
          Drag or swipe &middot; use <kbd>&larr;</kbd> <kbd>&rarr;</kbd> &middot; pauses on hover
        </p>
      </div>
    </section>
  );
}
