import Reveal from './Reveal.jsx';

export default function CTA() {
  /* Plain GET form to /signup. If the email box is empty, leave it out of the URL
     (disable it just long enough for the browser to build the query string). */
  const onSubmit = (e) => {
    const input = e.currentTarget.elements.email;
    if (!input.value) {
      input.disabled = true;
      setTimeout(() => { input.disabled = false; }, 0);
    }
  };

  return (
    <section className="cta" id="start">
      <div className="wrap">
        <Reveal className="ctab">
          <span className="lbl" style={{ color: 'var(--ink3)' }}>Your personal operating agent</span>
          <h2>Stop juggling five tools. <em>Start with one plan.</em></h2>
          <p>
            Create your free workspace and let KARNA turn exams, deadlines and applications into a
            plan you can actually follow.
          </p>
          <form className="form" action="/signup" method="get" onSubmit={onSubmit}>
            <input type="email" name="email" placeholder="you@college.edu" autoComplete="email" aria-label="Email address" />
            <button className="btn p" type="submit">Create my workspace</button>
          </form>
          <div className="trust">
            <span>Free to start</span>
            <span>Approve before anything is sent</span>
            <span>Google or email sign-in</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
