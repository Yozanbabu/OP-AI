# Hosting the frontend

## Render (static site)
Use the root `render.yaml` (New > Blueprint), or create a Static Site by hand:
- Root Directory: `opai-react`
- Build Command: `npm ci && npm run build`
- Publish Directory: `dist`
- Redirects/Rewrites: source `/*` -> destination `/index.html` (type Rewrite)
- Environment: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_API_URL`

Never commit build output (`dist/`, or hashed files like `assets/index-XXXX.js`) into the repo.
The host builds it. A stale or partial copy in the repo is what causes the
"Failed to load module script ... MIME type text/html" error.

## Other hosts
Vercel and Netlify read `vercel.json` / `netlify.toml`. For Apache use `public/.htaccess`; nginx: `try_files $uri /index.html;`.

## Supabase / Google checklist
- Supabase > Authentication > URL Configuration: Site URL = your live site, add `https://YOURSITE/login` to Redirect URLs.
- Backend `FRONTEND_URL` must equal your live site exactly (CORS).
