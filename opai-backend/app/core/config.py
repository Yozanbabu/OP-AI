from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: str = "development"
    frontend_url: str = "http://localhost:5173"

    supabase_url: str = ""
    supabase_jwt_secret: str = ""
    supabase_service_role_key: str = ""
    database_url: str = ""

    # Google OAuth (Gmail sender). Create an OAuth client (type: Web) in Google Cloud Console.
    google_client_id: str = ""
    google_client_secret: str = ""
    google_redirect_uri: str = ""  # default: <FRONTEND_URL>/gmail/callback
    token_encryption_key: str = ""  # Fernet key; encrypts Gmail refresh tokens at rest
    gmail_daily_cap: int = 30

    groq_api_key: str = ""
    groq_model: str = "llama-3.3-70b-versatile"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    llm_timeout_s: float = 60.0
    ai_per_minute: int = 12
    ai_per_day: int = 300

    r2_account_id: str = ""
    r2_access_key_id: str = ""
    r2_secret_access_key: str = ""
    r2_bucket: str = "opai-private-storage"
    storage_quota_mb: int = 100
    max_upload_mb: int = 25

    @property
    def db_url(self) -> str:
        url = self.database_url or "sqlite:///./opai_dev.db"
        if url.startswith("postgresql://"):  # Supabase gives postgresql://, SQLAlchemy needs the psycopg driver
            url = url.replace("postgresql://", "postgresql+psycopg://", 1)
        return url

    @property
    def gmail_redirect(self) -> str:
        return self.google_redirect_uri or f"{self.frontend_url.rstrip('/')}/gmail/callback"

    @property
    def jwt_issuer(self) -> str:
        return f"{self.supabase_url.rstrip('/')}/auth/v1"


@lru_cache
def get_settings() -> Settings:
    return Settings()
