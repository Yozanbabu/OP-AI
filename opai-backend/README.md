# OPAI backend (FastAPI + Supabase + Cloudflare R2)

    python -m venv .venv && source .venv/bin/activate
    pip install -r requirements.txt
    cp .env.example .env            # fill Supabase + R2 values
    uvicorn app.main:app --reload --port 8000
    pytest -q

Start with `docs/BACKEND.md` (architecture, security model, setup checklist).
Schema: `supabase/migrations/0001_init.sql`.
