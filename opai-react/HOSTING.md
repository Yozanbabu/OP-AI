# Hosting OPAI (frontend)

Two ways. Pick one.

## A. Upload the ready-built site (no Node needed)
Use **opai-site-upload.zip**. Unzip it and upload the *contents* (index.html must sit at the web root) to any static host.

| Host | What to do |
|---|---|
| Netlify | Drag the unzipped folder onto app.netlify.com/drop |
| Cloudflare Pages | Create project, Direct Upload, drop the folder |
| Vercel | `npx vercel --prod` inside the unzipped folder (add the vercel.json from the source zip) |
| cPanel / Apache | Upload to `public_html` (the included `.htaccess` does the routing) |
| GitHub Pages | Push the contents to the publishing branch (`404.html` handles routing) |
| nginx | `location / { try_files $uri /index.html; }` |

Then open `config.js` on the server and set `apiUrl` to your backend's public https URL.

## B. Build it yourself
```
cp .env.example .env     # fill in the three VITE_ values
npm ci
npm run build            # output in dist/
```
On Vercel/Netlify just connect the repo and add the three VITE_ variables in the project settings.

## Login checklist (this is what usually breaks)
1. Every URL must return index.html (done by the files above). Test by opening /login directly.
2. Supabase > Authentication > URL Configuration: set **Site URL** to your live domain and add
   `https://YOURDOMAIN/login` to **Redirect URLs**. Without this, Google sign-in, verification emails and
   password resets send people back to localhost.
3. Google sign-in: add your live domain under Authorized JavaScript origins in Google Cloud.
4. Backend: set `FRONTEND_URL=https://YOURDOMAIN` (CORS allows only that origin) and
   add `https://YOURDOMAIN/gmail/callback` as an authorized redirect URI for Gmail.
5. The backend must be on https. An https site cannot call `http://localhost:8000`.
