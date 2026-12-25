"""Initial QuizArena schema (users, quizzes, questions, tentatives, tentative_questions, import_reports).

Revision ID: 20260401_0001
Revises:
Create Date: 2026-04-01 00:00:00
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "20260401_0001"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

json_variant = sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql")


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("full_name", sa.String(length=150), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("role", sa.String(length=20), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("email"),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    op.create_table(
        "quizzes",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("duration_max_seconds", sa.Integer(), nullable=False),
        sa.Column("network_margin_seconds", sa.Integer(), nullable=False),
        sa.Column("correct_points", sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column("wrong_points", sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column("facile_count", sa.Integer(), nullable=False),
        sa.Column("moyen_count", sa.Integer(), nullable=False),
        sa.Column("difficile_count", sa.Integer(), nullable=False),
        sa.Column("created_by_id", sa.Integer(), nullable=False),
        sa.Column("is_published", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["created_by_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_quizzes_created_by_id", "quizzes", ["created_by_id"], unique=False)
    op.create_index("ix_quizzes_is_published", "quizzes", ["is_published"], unique=False)

    op.create_table(
        "questions",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("quiz_id", sa.Integer(), nullable=False),
        sa.Column("text", sa.Text(), nullable=False),
        sa.Column("choices_json", json_variant, nullable=False),
        sa.Column("correct_index", sa.Integer(), nullable=False),
        sa.Column("difficulty", sa.String(length=20), nullable=False),
        sa.Column("points", sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column("source", sa.String(length=20), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["quiz_id"], ["quizzes.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_questions_quiz_id", "questions", ["quiz_id"], unique=False)
    op.create_index("ix_questions_difficulty", "questions", ["difficulty"], unique=False)

    op.create_table(
        "tentatives",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("quiz_id", sa.Integer(), nullable=False),
        sa.Column("student_id", sa.Integer(), nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("submitted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("deadline_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("score", sa.Numeric(precision=10, scale=2), nullable=True),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("rejection_reason", sa.String(length=255), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["quiz_id"], ["quizzes.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["student_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_tentatives_quiz_id", "tentatives", ["quiz_id"], unique=False)
    op.create_index("ix_tentatives_student_id", "tentatives", ["student_id"], unique=False)
    op.create_index("ix_tentatives_score", "tentatives", ["score"], unique=False)
    op.create_index("ix_tentatives_status", "tentatives", ["status"], unique=False)
    op.create_index(
        "ix_tentatives_leaderboard",
        "tentatives",
        ["quiz_id", "status", "score", "submitted_at"],
        unique=False,
    )

    op.create_table(
        "tentative_questions",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("tentative_id", sa.Integer(), nullable=False),
        sa.Column("question_id", sa.Integer(), nullable=False),
        sa.Column("order_index", sa.Integer(), nullable=False),
        sa.Column("selected_index", sa.Integer(), nullable=True),
        sa.Column("is_correct", sa.Boolean(), nullable=True),
        sa.ForeignKeyConstraint(["question_id"], ["questions.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["tentative_id"], ["tentatives.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("tentative_id", "question_id", name="uq_tentative_question"),
    )
    op.create_index(
        "ix_tentative_questions_tentative_id",
        "tentative_questions",
        ["tentative_id"],
        unique=False,
    )
    op.create_index(
        "ix_tentative_questions_question_id",
        "tentative_questions",
        ["question_id"],
        unique=False,
    )

    op.create_table(
        "import_reports",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("quiz_id", sa.Integer(), nullable=False),
        sa.Column("filename", sa.String(length=255), nullable=False),
        sa.Column("total_rows", sa.Integer(), nullable=False),
        sa.Column("accepted_count", sa.Integer(), nullable=False),
        sa.Column("rejected_count", sa.Integer(), nullable=False),
        sa.Column("rejected_details_json", json_variant, nullable=False),
        sa.Column("created_by_id", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["created_by_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["quiz_id"], ["quizzes.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_import_reports_quiz_id", "import_reports", ["quiz_id"], unique=False)
    op.create_index(
        "ix_import_reports_created_by_id", "import_reports", ["created_by_id"], unique=False
    )


def downgrade() -> None:
    op.drop_index("ix_import_reports_created_by_id", table_name="import_reports")
    op.drop_index("ix_import_reports_quiz_id", table_name="import_reports")
    op.drop_table("import_reports")

    op.drop_index("ix_tentative_questions_question_id", table_name="tentative_questions")
    op.drop_index("ix_tentative_questions_tentative_id", table_name="tentative_questions")
    op.drop_table("tentative_questions")

    op.drop_index("ix_tentatives_leaderboard", table_name="tentatives")
    op.drop_index("ix_tentatives_status", table_name="tentatives")
    op.drop_index("ix_tentatives_score", table_name="tentatives")
    op.drop_index("ix_tentatives_student_id", table_name="tentatives")
    op.drop_index("ix_tentatives_quiz_id", table_name="tentatives")
    op.drop_table("tentatives")

    op.drop_index("ix_questions_difficulty", table_name="questions")
    op.drop_index("ix_questions_quiz_id", table_name="questions")
    op.drop_table("questions")

    op.drop_index("ix_quizzes_is_published", table_name="quizzes")
    op.drop_index("ix_quizzes_created_by_id", table_name="quizzes")
    op.drop_table("quizzes")

    op.drop_index("ix_users_email", table_name="users")
    op.drop_table("users")
