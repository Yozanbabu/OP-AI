# OPAI backend: how it works

**Stack:** Supabase (Auth + Postgres) · Cloudflare R2 (files) · FastAPI (the brain) · Render (hosting).
No Firebase. No MongoDB. One login, one backend, one database with per-user isolation.

## 1. Request flow
```
Browser (Vercel)                    FastAPI (Render)                      Supabase / R2
   |  login (Supabase JS) ------------------------------------------------> Auth
   |  <-- access token (JWT) ---------------------------------------------- Auth
   |  fetch /karna/... + Bearer JWT -->  verify JWT (sig, exp, iss, aud)
   |                                     uid = token.sub  (never from body)
   |                                     SQL ... WHERE user_id = uid  -----> Postgres (RLS also checks)
   |  upload: ask /storage/upload-url -> check type, size, quota, mint URL
   |  PUT file directly --------------------------------------------------> R2 (private bucket)
   |  POST /storage/{id}/confirm ------> HEAD object, verify size, mark ready
```

## 2. Four walls around personal data
1. **Token check:** every protected route verifies the Supabase JWT (signature, expiry, issuer = your project, audience, role). Anonymous tokens are refused.
2. **App filter:** every query is `WHERE user_id = <uid from token>`. Someone else's record answers `404`, same as a missing one.
3. **Database RLS:** on Postgres each request runs as the `authenticated` role with the user's id, and every table has an owner-only policy (`supabase/migrations/0001_init.sql`). Even a coding mistake in step 2 cannot leak rows. Test: `test_rls_blocks_even_without_app_filter`.
4. **Files:** R2 has no RLS, so FastAPI checks ownership in `documents` before minting a 5-minute signed URL. Object keys are `users/<uid>/<module>/<doc-id>-<name>`. Bucket stays private.

The Supabase **service-role key** is used in exactly one place: deleting a user's login when they delete their account.

## 3. Modules (`app/modules/*`)
| Module | Endpoints | Status |
|---|---|---|
| account | `GET/PATCH/DELETE /me` | done |
| karna | `/karna/conversations`, `/messages` | storage done, model call = placeholder |
| academics | `/academics/subjects` | done (subjects); marks/backlogs later |
| data | `GET /data`, `PUT/DELETE /data/{key}`, `DELETE /data` | done: every page's saved state lives in the account |
| gmail | `/gmail/connect`, `/callback`, `/status`, `/send`, `/disconnect` | done |
| storage | `/storage/upload-url`, `/confirm`, list, `/download-url`, delete | done |
| exams, study_workflow, internships, professors, applications, outreach, resume_lab, projects, notifications, agents | | not started |

Shared (non-private) data such as the professor directory will live in tables with **no** `user_id`, readable by every signed-in user, writable by nobody via the API.

## 3b. Per-user page data (`/data`)
Pages still read/write `localStorage`; `frontend/src/lib/cloudSync.js` loads the signed-in user's documents from `user_data` before the page renders and mirrors every later save back (debounced). Server wins on conflict, backend-down means sync stays off for that visit (never overwrites). Logout, or signing in as a different user, wipes the local copy. Limits: 2 MB per document, 10 MB per user. First login on a browser uploads that browser's existing local data once.

## 3c. Gmail sender (OAuth)
User clicks **Connect Gmail** → Google consent for `gmail.send` only (can send, cannot read the inbox) → Google returns to the **frontend** `/gmail/callback` → frontend posts `code+state` to the backend with the user's token. `state` is encrypted, expires in 10 min and is bound to the user who started it, so a crafted link cannot attach someone else's Gmail to an attacker's account. The refresh token is Fernet-encrypted and stored in `gmail_connections`, a server-only table (RLS on, no policies, no grants: even the publishable key cannot read it). `/send` sends ONE email per call to one validated recipient, rejects header injection, and enforces `GMAIL_DAILY_CAP` (default 30/24h) from `sent_mail`. Revoked access is detected and the connection is forgotten. Disconnect and account deletion revoke the token at Google.

## 4. Setup checklist
**Supabase:** create project `opai-dev` (Mumbai) → Authentication › Providers: enable Email with **Confirm email ON**, enable Google → URL config: Site URL = your frontend URL, add `http://localhost:5173/login` to redirect URLs → SQL editor: run `supabase/migrations/0001_init.sql` → copy URL, publishable key, and the Session-pooler Postgres URI.
**Cloudflare R2:** create bucket `opai-private-storage` (private) → create an API token scoped to that bucket (Object Read & Write) → add a CORS rule: allow `PUT`, `GET`, `HEAD` from your frontend origin, header `Content-Type`.
**Google (Gmail sender):** console.cloud.google.com → new project → APIs & Services › enable **Gmail API** → OAuth consent screen (External; add yourself as a **Test user**) → add scope `.../auth/gmail.send` → Credentials › Create **OAuth client ID** (Web) → Authorized redirect URI = `<FRONTEND_URL>/gmail/callback` (and `http://localhost:5173/gmail/callback` for dev) → put client id/secret in `backend/.env`. Generate `TOKEN_ENCRYPTION_KEY` with the command in `.env.example`. Note: `gmail.send` is a *sensitive* scope; in Testing mode only listed test users can connect (max 100), and the refresh token expires after 7 days. Publishing the app needs Google's verification.
**Migrations:** run `0001_init.sql`, then `0002_user_data_gmail.sql`.
**Env:** fill `backend/.env` (see `.env.example`) and the frontend `.env`. On Render/Vercel set the same variables in the dashboard.

## 5. Tests
`pytest -q` runs against sqlite. For the real check run against Postgres:
`DATABASE_URL=postgresql://... pytest -q tests/test_isolation.py` (needs the migration applied and a role that can `SET ROLE authenticated`, which Supabase's `postgres` user can).

## 6. Not built yet
Attaching a CV to Gmail sends (could reuse R2 documents), rate limiting on the API (Supabase already rate-limits login), MFA, "log out all devices" button (`supabase.auth.signOut({scope:'global'})`), data export, pgvector memory for KARNA, Alembic-style migration tooling, monitoring/backups.
