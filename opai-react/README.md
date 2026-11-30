# OPAI frontend (React + Vite)

Your static pages rebuilt as React. Each original `.html` page becomes one Vite entry, so URLs,
relative redirects (`today.html`, `onboarding.html`) and your backend routing keep working.

| Page | Entry | Source |
|---|---|---|
| Landing (`/`) | `index.html` | `src/main.jsx` |
| Log in / Sign up (`/login`, `/signup`) | `login.html` | `src/login/main.jsx` |

## Run it

```bash
npm install
npm run dev        # http://localhost:5173  (also /login and /signup)
npm run build      # outputs to dist/  (index.html + login.html + assets)
npm run preview    # serve the production build locally
```

Requires Node 20.19+ (or 22.12+) for Vite 7.

## Structure

```
index.html, login.html     Vite entries: <head> tags + #root
public/                    Served as-is: assets/, icons/, manifest.json (+ your sw.js)
vite.config.js             Both entries, plus /login and /signup -> login.html in dev/preview
src/
  main.jsx, App.jsx        Landing page
  components/              Landing sections + shared bits (Brand, Reveal, icons)
  data/content.js          ALL landing copy (slides, steps, demo scenarios, footer links)
  hooks/useReveal.js       Scroll-reveal
  styles/global.css        Landing stylesheet (unchanged from the original)
  login/
    main.jsx               Mounts <LoginPage/>
    LoginPage.jsx          Layout: header + Showcase + AuthCard
    AuthCard.jsx           The form (presentational)
    useAuthForm.js         ALL auth state + behaviour (Supabase calls, verify-email, reset password)
    authErrors.js          Supabase error code -> friendly message
    params.js              ?mode / ?next / ?out + /signup handling
    login.css              Login stylesheet (unchanged from the original)
  lib/
    supabase.js            Supabase client (reads VITE_SUPABASE_* from .env)
    api.js                 fetch() to the OPAI backend with the user's token + R2 upload helpers
    session.js             logout + clearing cached user data on logout / account switch
    serviceWorker.js       Registers /sw.js (production builds only)
    motion.js              prefers-reduced-motion helper
```

## Login page notes

- Auth is Supabase (email + password with mandatory email verification, Google, password reset). Copy `.env.example` to `.env`.
- `/signup` and `?mode=signup` open on the Sign up tab. In production **your backend must serve
  `login.html` for both `/login` and `/signup`** (as it did for the old file). `npm run dev` and
  `npm run preview` do this for you.
- After sign-in it still goes to `today.html` (or `onboarding.html?next=...` for new Google users). Those
  stay plain links to your existing pages until they are converted.
- The service worker (`/sw.js`) is registered only in production builds. Keep your `sw.js` in `public/`.

## Adding the next page

1. Put `somepage.html` (just `<div id="root">` + a module script) at the project root.
2. Add `src/somepage/main.jsx` and its components.
3. Add it to `build.rollupOptions.input` in `vite.config.js`.

## Landing images

`public/assets/landing/*.webp`: stairs, research, time, resume, projects, code, brain, vault, network,
idea (the ten carousel slides) and planet, crowd, rings (the gallery strip).

## Notes

- `/privacy`, `/terms`, `/feedback.html` and the app pages are still links to your existing pages, so they 404
  under `npm run dev` unless you proxy them (`server.proxy` in `vite.config.js`).
- To serve this from your backend, point its static-file root at `dist/` instead of `frontend/`.
- `og:image` in `index.html` is an absolute `https://opai.live/...` URL. Keep it that way for link previews.
- `public/assets/opai-logo-96.png` and `public/icons/*` are placeholders. Replace them with the real files.
