"""Add normalized category column and indexes on quizzes and questions.

Revision ID: 20260402_0002
Revises: 20260401_0001
Create Date: 2026-04-02 00:00:00
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa

revision: str = "20260402_0002"
down_revision: str | Sequence[str] | None = "20260401_0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "quizzes",
        sa.Column(
            "category",
            sa.String(length=30),
            nullable=False,
            server_default="INFORMATIQUE",
        ),
    )
    op.create_index("ix_quizzes_category", "quizzes", ["category"], unique=False)

    op.add_column(
        "questions",
        sa.Column(
            "category",
            sa.String(length=30),
            nullable=False,
            server_default="INFORMATIQUE",
        ),
    )
    op.create_index("ix_questions_category", "questions", ["category"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_questions_category", table_name="questions")
    op.drop_column("questions", "category")

    op.drop_index("ix_quizzes_category", table_name="quizzes")
    op.drop_column("quizzes", "category")
