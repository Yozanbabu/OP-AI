# OPAI backend (FastAPI + Supabase + Cloudflare R2)

    python -m venv .venv && source .venv/bin/activate
    pip install -r requirements-dev.txt
    cp .env.example .env            # fill Supabase + R2 values
    uvicorn app.main:app --reload --port 8000
    pytest -q

Start with `docs/BACKEND.md` (architecture, security model, setup checklist).
Schema: `supabase/migrations/0001_init.sql`.

## Deploy on Render
See `render.yaml`. Build: `pip install -r requirements.txt`. Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
Python is pinned to 3.12 (`.python-version`); without it Render uses the newest Python and old wheels may be missing.
