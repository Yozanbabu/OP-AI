# OPAI landing page (React + Vite)

The original single-file `frontend/index.html`, rebuilt as a React app. Look, copy and behaviour are unchanged.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # outputs to dist/
npm run preview    # serve the production build locally
```

Requires Node 20.19+ (or 22.12+) for Vite 7.

## Structure

```
index.html                 Vite entry: <head> tags (title, OG, fonts, icons) + #root
public/
  assets/landing/*.webp    The 13 landing images (same paths as before)
  assets/opai-logo-96.png  Logo  (PLACEHOLDER, replace with the real one)
  icons/                   favicon-32.png, icon-192.png (PLACEHOLDERS)
  manifest.json
src/
  main.jsx                 Mounts <App/>
  App.jsx                  Page layout
  styles/global.css        The original stylesheet, unchanged
  data/content.js          ALL copy: slides, steps, demo scenarios, footer links
  hooks/useReveal.js       Scroll-reveal (one shared IntersectionObserver)
  lib/motion.js            prefers-reduced-motion helper
  components/
    Header, Hero, HeroTerminal, Workspaces (carousel), HowItWorks,
    Demo, Gallery, CTA, Footer, Reveal, Brand, icons
```

To change wording or add a slide / demo scenario, edit `src/data/content.js`. No JSX changes needed.

## Images

| File in `public/assets/landing/` | Used for |
|---|---|
| stairs | Slide 1, Internship Radar |
| research | Slide 2, Academics Lab |
| time | Slide 3, Today |
| resume | Slide 4, Resume Lab |
| projects | Slide 5, Project Mgmt |
| code | Slide 6, DSA Sparring |
| brain | Slide 7, KARNA AI |
| vault | Slide 8, Your Docs |
| network | Slide 9, Warm Outreach |
| idea | Slide 10, Daily Briefs |
| planet / crowd / rings | Gallery strip |

## Notes

- `/login`, `/signup`, `/privacy`, `/terms` and `/feedback.html` are still plain links to your existing
  backend pages, so they will 404 under `npm run dev` unless you proxy them (`server.proxy` in `vite.config.js`).
- To serve this from your backend, point its static-file root at `dist/` instead of `frontend/`.
- `og:image` in `index.html` is an absolute `https://opai.live/...` URL. Keep it that way for link previews.
