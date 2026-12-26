"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

_ROOT_ENV = Path(__file__).resolve().parents[3] / ".env"
_BACKEND_ENV = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    """Typed application settings."""

    model_config = SettingsConfigDict(
        env_file=[str(_ROOT_ENV), str(_BACKEND_ENV)],
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "QuizArena API"
    APP_VERSION: str = "1.0.0"

    DATABASE_URL: str = "sqlite:///./quizarena_local.db"

    JWT_SECRET: str = "change-me-in-env-at-least-32-characters-long"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    FRONTEND_URL: str = "http://localhost:5173"
    CORS_ORIGINS: str = "http://localhost:5173"

    OPEN_TRIVIA_BASE_URL: str = "https://opentdb.com/api.php"
    OPEN_TRIVIA_TIMEOUT_SECONDS: float = 5.0

    CLOUDINARY_CLOUD_NAME: str = ""
    CLOUDINARY_API_KEY: str = ""
    CLOUDINARY_API_SECRET: str = ""

    @property
    def cloudinary_configured(self) -> bool:
        """Return True when all required Cloudinary credentials are set."""
        return bool(
            self.CLOUDINARY_CLOUD_NAME.strip()
            and self.CLOUDINARY_API_KEY.strip()
            and self.CLOUDINARY_API_SECRET.strip()
        )

    @property
    def normalized_database_url(self) -> str:
        """Normalize Supabase PostgreSQL URI to SQLAlchemy psycopg2 dialect."""
        url = self.DATABASE_URL.strip()
        if url.startswith("postgres://"):
            return "postgresql+psycopg2://" + url[len("postgres://") :]
        if url.startswith("postgresql://") and "+psycopg" not in url:
            return "postgresql+psycopg2://" + url[len("postgresql://") :]
        return url

    @property
    def allowed_cors_origins(self) -> list[str]:
        """Return strictly allowed CORS origins: FRONTEND_URL, CORS_ORIGINS, and dev localhost."""
        origins: list[str] = []
        raw_items = [self.FRONTEND_URL, "http://localhost:5173", *self.CORS_ORIGINS.split(",")]
        for item in raw_items:
            cleaned = item.strip().rstrip("/")
            if cleaned and cleaned not in origins:
                origins.append(cleaned)
        return origins


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
