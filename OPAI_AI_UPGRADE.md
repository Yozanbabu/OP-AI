> Superseded for AI provider configuration by KARNA_RAG_DEPLOYMENT.md.

# OPAI — KARNA + Academics AI upgrade

## What changed
- KARNA now uses authenticated FastAPI conversation routes and POST/SSE streaming. The backend saves completed user/assistant pairs in existing conversation/message tables. Failed or interrupted model responses are not saved as successful answers. The chat UI loads history from the backend instead of mirroring another copy into `user_data`.
- Academics preserves its syllabus canvas, unit cards, zoom/pan, and setup flow. PDF/text extraction stays in the browser. AI parsing is attempted using the first 14,000 characters; local parsing is the fallback. Select a unit and press **Generate AI study pack** for a detailed summary, practice questions and answer points. Ask follow-up questions in the Academics chat after setup. Cached generated packs and existing workspace state use the existing per-account `/data` sync. Exports include generated packs when available; other units use local outlines.
- Both interfaces have staggered entrance, hover, focus, thinking and streaming animations with reduced-motion CSS. No additional frontend dependencies.
- AI credentials stay on the server. Existing Supabase authentication and PostgreSQL RLS design remain in place. Backend AI routes use per-user rate limits and validated input. Cache sync rejects unowned legacy caches and stops on account changes. KARNA links are restricted to known internal app paths.

## Run backend locally
In PowerShell from the extracted project:

```powershell
cd opai-backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
Copy-Item .env.example .env
# Fill .env with your existing Supabase/R2/Gmail settings and one AI key.
python -m uvicorn app.main:app --reload --port 8000
```

In a second terminal:

```powershell
cd opai-react
npm ci
Copy-Item .env.example .env
# Fill frontend Supabase URL/publishable key and VITE_API_URL.
npm run dev
```

## Render configuration
Deploy the backend as a **Web Service** (not a Static Site):
- Root: `opai-backend`
- Build: `pip install -r requirements.txt`
- Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Health: `/health`
- Retain all existing database, Supabase, frontend origin, R2 and Gmail environment variables.
- Add `GROQ_API_KEY` and/or `GEMINI_API_KEY` in the backend Environment settings. Default model IDs are `llama-3.3-70b-versatile` and `gemini-2.5-flash`; override `GROQ_MODEL` or `GEMINI_MODEL` to match an available model in your provider account. Provider availability was not verified live. Groq is attempted first; fallback happens before the first visible output only. No keys are needed in the React bundle.
- `AI_PER_MINUTE=12`, `AI_PER_DAY=300` are process-local, rolling limits; use a shared limiter for multiple workers/instances and restart-resistant enforcement.
- Frontend Static Site root: `opai-react`, build `npm ci && npm run build`, publish `dist`. Set `VITE_API_URL` to your backend HTTPS origin. Use Node 22 or a compatible version.
- Existing Supabase migrations are required for production. This upgrade does not add new DB tables or migrations. Do not recreate a live database.

## Verify
```powershell
cd opai-backend
python -m pytest -q
```
From `opai-react`:
```powershell
npm ci
npm run build
```
Sign in as account A, ask KARNA a question, reload, and confirm the saved conversation. Open Academics, use a sample syllabus, finish setup, generate a study pack and ask a follow-up. Sign out and sign in as account B: A's conversations and study workspace should not appear. Test the same using a second browser/tab and real Supabase PostgreSQL policies. Check light/dark/mobile layout, reduced motion, provider errors and Stop behavior.

## Validation and known limitations
- Backend tests: 28 passed, 1 skipped (real PostgreSQL RLS test; local SQLite used). AI provider calls in tests are mocked. No actual API key, hosted services or deployment was tested. The existing browser cloud-sync layer is best-effort; verify multi-tab/account switching and remote saving against the real service.
- Modified frontend JSX/JS files parsed successfully using TypeScript's parser. Full npm installation/build and visual/browser testing were blocked by network dependency availability in the execution environment. Do these checks before deployment.
- Prior browser-only KARNA chats are not automatically imported into the new server conversation tables; existing server conversation history is loaded. No database reset is performed. Unowned legacy local caches are cleared on sign-in to avoid exposing another person's records.
- Stop aborts the browser request. If the server has already completed and saved a reply before disconnect, reopen the chat to see it. In-flight generation locks and quotas are process-local. No claim of distributed rate limiting or production security certification.
- Syllabus extraction handles text-based PDFs and text files, not OCR of scanned images. AI-generated text may contain errors; review against the actual syllabus. Syllabus excerpts, recent chat context and generated requests are transmitted to the configured AI provider.
