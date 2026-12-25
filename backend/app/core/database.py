"""SQLAlchemy 2.0 database engine and session management."""

from collections.abc import Generator
from typing import Any

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings


class Base(DeclarativeBase):
    """Base declarative class for all ORM models."""


def build_engine(database_url: str):
    """Create a SQLAlchemy engine compatible with both Supabase PostgreSQL and SQLite."""
    connect_args: dict[str, Any] = {}
    engine_kwargs: dict[str, Any] = {"pool_pre_ping": True}

    if database_url.startswith("sqlite"):
        connect_args["check_same_thread"] = False
    else:
        # Supabase PostgreSQL requires SSL; honor sslmode from URL or default to require.
        if "sslmode=" not in database_url and "supabase" in database_url:
            connect_args["sslmode"] = "require"
        engine_kwargs["pool_size"] = 5
        engine_kwargs["max_overflow"] = 5
        engine_kwargs["pool_recycle"] = 300

    return create_engine(database_url, connect_args=connect_args, **engine_kwargs)


settings = get_settings()
engine = build_engine(settings.normalized_database_url)
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    """Yield a transactional SQLAlchemy session per HTTP request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
