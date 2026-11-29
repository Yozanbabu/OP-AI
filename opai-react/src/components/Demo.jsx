import { useEffect, useRef, useState } from 'react';
import Reveal from './Reveal.jsx';
import { SCENARIOS } from '../data/content.js';
import { prefersReducedMotion } from '../lib/motion.js';

const STATUS = {
  idle: 'Ready. Press run to see what KARNA would propose.',
  running: 'KARNA is working\u2026',
  ready: 'Waiting for your approval. Nothing has changed yet.',
  approved: 'Approved by you.',
};

export default function Demo() {
  const [key, setKey] = useState('study');
  const [phase, setPhase] = useState('idle'); // idle | running | ready | approved
  const [lines, setLines] = useState([]);
  const [ran, setRan] = useState(false); // has this scenario finished a run yet?
  const [runId, setRunId] = useState(0); // remounts log lines so each run animates in fresh
  const timers = useRef([]);

  const sc = SCENARIOS[key];

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const selectTab = (k) => {
    clearTimers();
    setKey(k);
    setPhase('idle');
    setLines([]);
    setRan(false);
  };

  const run = () => {
    clearTimers();
    setLines([]);
    setPhase('running');
    setRunId((n) => n + 1);

    const instant = prefersReducedMotion();
    sc.log.forEach(([text, cls], i) => {
      timers.current.push(
        setTimeout(() => {
          setLines((prev) => [...prev, { mark: '>', cls, text }]);
          if (i === sc.log.length - 1) {
            setPhase('ready');
            setRan(true);
          }
        }, instant ? 0 : i * 750)
      );
    });
  };

  const approve = () => {
    setLines((prev) => [...prev, { mark: '\u2713', cls: 'ok', text: sc.done }]);
    setPhase('approved');
  };

  return (
    <section id="demo">
      <div className="wrap">
        <Reveal className="demo">
          <div className="demo-h">
            <h2>Try the flow, <em>step by step.</em></h2>
            <div className="tabs" role="tablist" aria-label="Choose a scenario">
              {Object.entries(SCENARIOS).map(([k, s]) => (
                <button
                  key={k}
                  className={`tab${k === key ? ' on' : ''}`}
                  type="button"
                  role="tab"
                  aria-selected={k === key}
                  onClick={() => selectTab(k)}
                >
                  {s.tab}
                </button>
              ))}
            </div>
          </div>

          <div className="sim">
            <div className="sim-t">
              <h3>{sc.heading}</h3>
              <span className="tagpill" style={{ '--ac': sc.ac[0], '--as': sc.ac[1] }}>
                <i />{sc.badge}
              </span>
            </div>
            <p>{sc.description}</p>

            <div className="mini3">
              {sc.metrics.map(([label, value]) => (
                <div key={label} className="mini" style={{ '--ac': sc.ac[0] }}>
                  <span className="lbl" style={{ color: 'var(--ink3)' }}>{label}</span>
                  <b>{value}</b>
                </div>
              ))}
            </div>

            <div className="log" aria-live="polite">
              {lines.map((l, i) => (
                <div key={`${runId}-${i}`}>
                  <span className={l.cls}>{l.mark}</span> {l.text}
                </div>
              ))}
            </div>

            <div className="sim-f">
              <span className="m">{STATUS[phase]}</span>
              <div style={{ display: 'flex', gap: '.6rem', flexWrap: 'wrap' }}>
                <button className="btn g" type="button" hidden={phase !== 'ready'} onClick={approve}>
                  Approve plan
                </button>
                <button className="btn p" type="button" disabled={phase === 'running'} onClick={run}>
                  {ran ? 'Run again' : <>Run sample &rarr;</>}
                </button>
              </div>
            </div>
          </div>
        </Reveal>
        <p className="fine">Scenarios use illustrative data. Nothing here touches a real account.</p>
      </div>
    </section>
  );
}
