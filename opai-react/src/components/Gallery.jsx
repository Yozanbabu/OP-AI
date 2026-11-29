import Reveal from './Reveal.jsx';
import { GALLERY } from '../data/content.js';

export default function Gallery() {
  return (
    <div className="strip">
      <div className="wrap g">
        {GALLERY.map((g) => (
          <Reveal as="figure" key={g.src}>
            <img
              src={g.src}
              alt={g.alt}
              loading="lazy"
              decoding="async"
              style={g.position ? { objectPosition: g.position } : undefined}
            />
            <figcaption><b>{g.title}</b>{g.text}</figcaption>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
