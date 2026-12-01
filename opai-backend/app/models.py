"""Every private table has user_id (= Supabase auth.users.id), indexed. Shared tables (professors, ...) come later and have none."""
import uuid
from datetime import datetime, timezone

from typing import Any

from sqlalchemy import JSON, DateTime, Float, ForeignKey, Integer, String, Text, Uuid
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base

UUID = Uuid(as_uuid=False)
JSONType = JSON().with_variant(JSONB(), "postgresql")


def _id() -> str:
    return str(uuid.uuid4())


def _now() -> datetime:
    return datetime.now(timezone.utc)


class Profile(Base):
    __tablename__ = "profiles"
    user_id: Mapped[str] = mapped_column(UUID, primary_key=True)
    email: Mapped[str | None] = mapped_column(String)
    display_name: Mapped[str | None] = mapped_column(String(120))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class Conversation(Base):
    __tablename__ = "conversations"
    id: Mapped[str] = mapped_column(UUID, primary_key=True, default=_id)
    user_id: Mapped[str] = mapped_column(UUID, index=True)
    title: Mapped[str] = mapped_column(String(200), default="New chat")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class Message(Base):
    __tablename__ = "messages"
    id: Mapped[str] = mapped_column(UUID, primary_key=True, default=_id)
    conversation_id: Mapped[str] = mapped_column(ForeignKey("conversations.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[str] = mapped_column(UUID, index=True)  # duplicated on purpose: defense in depth
    role: Mapped[str] = mapped_column(String(16))  # user | assistant
    sources: Mapped[Any] = mapped_column(JSONType, default=list)
    content: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class Subject(Base):
    __tablename__ = "subjects"
    id: Mapped[str] = mapped_column(UUID, primary_key=True, default=_id)
    user_id: Mapped[str] = mapped_column(UUID, index=True)
    name: Mapped[str] = mapped_column(String(160))
    credits: Mapped[int] = mapped_column(Integer, default=0)
    grade: Mapped[str | None] = mapped_column(String(4))
    attendance_pct: Mapped[float | None] = mapped_column(Float)


class Document(Base):
    """Metadata for a file stored in Cloudflare R2. The bytes live in R2, ownership lives here."""
    __tablename__ = "documents"
    id: Mapped[str] = mapped_column(UUID, primary_key=True, default=_id)
    user_id: Mapped[str] = mapped_column(UUID, index=True)
    module: Mapped[str] = mapped_column(String(32))
    object_key: Mapped[str] = mapped_column(String(300), unique=True)
    filename: Mapped[str] = mapped_column(String(200))
    content_type: Mapped[str] = mapped_column(String(100))
    size_bytes: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(16), default="pending")  # pending -> ready
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class UserData(Base):
    """Per-user JSON documents, one per app page (academics, resume, iit-mail ...). Replaces browser-only localStorage."""
    __tablename__ = "user_data"
    user_id: Mapped[str] = mapped_column(UUID, primary_key=True)
    key: Mapped[str] = mapped_column(String(60), primary_key=True)
    value: Mapped[Any] = mapped_column(JSONType)
    size_bytes: Mapped[int] = mapped_column(Integer, default=0)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class GmailConnection(Base):
    """SERVER-ONLY. refresh_token_enc is Fernet-encrypted; no API ever returns it."""
    __tablename__ = "gmail_connections"
    user_id: Mapped[str] = mapped_column(UUID, primary_key=True)
    google_email: Mapped[str] = mapped_column(String(320))
    refresh_token_enc: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class SentMail(Base):
    """SERVER-ONLY log of mail sent through OPAI (also powers the daily cap)."""
    __tablename__ = "sent_mail"
    id: Mapped[str] = mapped_column(UUID, primary_key=True, default=_id)
    user_id: Mapped[str] = mapped_column(UUID, index=True)
    to_addr: Mapped[str] = mapped_column(String(320))
    subject: Mapped[str] = mapped_column(String(300))
    gmail_message_id: Mapped[str | None] = mapped_column(String(64))
    sent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, index=True)


class KnowledgeSource(Base):
    """Private extracted knowledge; no original binary is retained."""
    __tablename__ = 'karna_knowledge'
    id: Mapped[str] = mapped_column(UUID, primary_key=True, default=_id)
    user_id: Mapped[str] = mapped_column(UUID, index=True)
    title: Mapped[str] = mapped_column(String(200))
    digest: Mapped[str] = mapped_column(String(64))
    chunks: Mapped[Any] = mapped_column(JSONType)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
