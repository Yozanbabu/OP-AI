import Reveal from './Reveal.jsx';
import { StepIcon } from './icons.jsx';
import { STEPS } from '../data/content.js';

export default function HowItWorks() {
  return (
    <section className="how" id="how">
      <div className="wrap">
        <Reveal className="hc">
          <span className="lbl eyebrow">How it works</span>
          <h2>Ask. Plan. <em>Approve.</em></h2>
          <p>OPAI is built so that you stay in charge. It does the thinking and the busywork. You make the calls.</p>
        </Reveal>

        <div className="steps">
          {STEPS.map((s) => (
            <Reveal key={s.label} className="step" style={{ '--ac': s.ac, '--as': s.as }}>
              <div className="ico"><StepIcon name={s.icon} /></div>
              <span className="lbl">{s.label}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              <div className="foot"><span className="tagpill"><i />{s.tag}</span></div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
