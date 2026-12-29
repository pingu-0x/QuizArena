"""Enable Row Level Security (deny-all for PostgREST) on all public tables.

Revision ID: 20260404_0004
Revises: 20260403_0003
Create Date: 2026-04-04 00:00:00
"""

from collections.abc import Sequence

import app.models  # noqa: F401 -- ensure all ORM tables are registered on Base.metadata
from alembic import op
from app.core.database import Base

revision: str = "20260404_0004"
down_revision: str | Sequence[str] | None = "20260403_0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def _target_tables() -> list[str]:
    """Return all ORM tables plus alembic_version in deterministic order."""
    return sorted(set(Base.metadata.tables.keys()) | {"alembic_version"})


def upgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name != "postgresql":
        return

    preparer = bind.dialect.identifier_preparer
    for table_name in _target_tables():
        quoted_table = preparer.quote(table_name)
        op.execute(f"ALTER TABLE IF EXISTS public.{quoted_table} ENABLE ROW LEVEL SECURITY")


def downgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name != "postgresql":
        return

    preparer = bind.dialect.identifier_preparer
    for table_name in _target_tables():
        quoted_table = preparer.quote(table_name)
        op.execute(f"ALTER TABLE IF EXISTS public.{quoted_table} DISABLE ROW LEVEL SECURITY")
