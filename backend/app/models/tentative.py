"""Tentative (Attempt) and TentativeQuestion ORM models."""

from datetime import UTC, datetime
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import TentativeStatus


class Tentative(Base):
    """Student quiz attempt with server-enforced chrono and score."""

    __tablename__ = "tentatives"
    __table_args__ = (
        Index("ix_tentatives_leaderboard", "quiz_id", "status", "score", "submitted_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    quiz_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("quizzes.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    student_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
    )
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    deadline_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    score: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), index=True, nullable=True)
    status: Mapped[TentativeStatus] = mapped_column(
        Enum(TentativeStatus, name="tentative_status_enum", native_enum=False, length=20),
        default=TentativeStatus.EN_COURS,
        nullable=False,
        index=True,
    )
    rejection_reason: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
    )

    quiz: Mapped["Quiz"] = relationship(back_populates="tentatives")  # noqa: F821
    student: Mapped["User"] = relationship(back_populates="tentatives")  # noqa: F821
    tentative_questions: Mapped[list["TentativeQuestion"]] = relationship(
        back_populates="tentative",
        cascade="all, delete-orphan",
        order_by="TentativeQuestion.order_index",
    )


class TentativeQuestion(Base):
    """Snapshot of a drawn question inside a specific student tentative."""

    __tablename__ = "tentative_questions"
    __table_args__ = (
        UniqueConstraint("tentative_id", "question_id", name="uq_tentative_question"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    tentative_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("tentatives.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    question_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("questions.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    order_index: Mapped[int] = mapped_column(Integer, nullable=False)
    selected_index: Mapped[int | None] = mapped_column(Integer, nullable=True)
    is_correct: Mapped[bool | None] = mapped_column(Boolean, nullable=True)

    tentative: Mapped["Tentative"] = relationship(back_populates="tentative_questions")
    question: Mapped["Question"] = relationship(back_populates="tentative_questions")  # noqa: F821
