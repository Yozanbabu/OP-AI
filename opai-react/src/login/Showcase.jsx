/* Decorative panel on the left (hidden on small screens and from screen readers). */
export default function Showcase() {
  return (
    <aside className="show" aria-hidden="true">
      <figure>
        <img src="/assets/landing/stairs.webp" alt="" decoding="async" />
        <div className="cap">
          <span className="lbl"><span className="beacon" />Your personal operating agent</span>
          <h2>One plan for exams, projects and <em>internships.</em></h2>
          <p>Ask KARNA in plain language, then approve anything important before it happens.</p>
        </div>
      </figure>
    </aside>
  );
}
