from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import models  # noqa: F401  (registers tables)
from .core.config import get_settings
from .db import Base, engine
from sqlalchemy import inspect
from .modules.academics.ai import router as academics_ai
from .modules.academics.router import router as academics
from .modules.account.router import router as account
from .modules.gmail.router import router as gmail
from .modules.iitmail.router import router as iitmail
from .modules.karna.router import router as karna
from .modules.karna.rag import router as knowledge
from .modules.storage.router import router as storage
from .modules.userdata.router import router as userdata


@asynccontextmanager
async def lifespan(_: FastAPI):
    if engine.dialect.name == "sqlite":  # local dev only. Postgres schema comes from supabase/migrations/*.sql
        Base.metadata.create_all(engine)
        if "sources" not in {c["name"] for c in inspect(engine).get_columns("messages")}:
            with engine.begin() as conn:
                conn.exec_driver_sql("ALTER TABLE messages ADD COLUMN sources JSON NOT NULL DEFAULT '[]'")
    yield


s = get_settings()
app = FastAPI(title="OPAI API", lifespan=lifespan,
              docs_url="/docs" if s.app_env != "production" else None, redoc_url=None, openapi_url=None if s.app_env == "production" else "/openapi.json")
app.add_middleware(CORSMiddleware, allow_origins=[s.frontend_url], allow_credentials=True,
                   allow_methods=["*"], allow_headers=["Authorization", "Content-Type"])
for r in (account, userdata, gmail, iitmail, karna, knowledge, academics, academics_ai, storage):
    app.include_router(r)


@app.get("/health")
def health():
    return {"ok": True}
