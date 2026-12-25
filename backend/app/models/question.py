"""Question ORM model."""

from datetime import UTC, datetime
from decimal import Decimal

from sqlalchemy import JSON, DateTime, Enum, ForeignKey, Integer, Numeric, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import Category, Difficulty, QuestionSource

JSONVariant = JSON().with_variant(JSONB(), "postgresql")


class Question(Base):
    """QCM question belonging to a quiz."""

    __tablename__ = "questions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    quiz_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("quizzes.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    text: Mapped[str] = mapped_column(Text, nullable=False)
    choices_json: Mapped[list[str]] = mapped_column(JSONVariant, nullable=False)
    correct_index: Mapped[int] = mapped_column(Integer, nullable=False)
    difficulty: Mapped[Difficulty] = mapped_column(
        Enum(Difficulty, name="difficulty_enum", native_enum=False, length=20),
        index=True,
        nullable=False,
    )
    category: Mapped[Category] = mapped_column(
        Enum(Category, name="question_category_enum", native_enum=False, length=30),
        default=Category.INFORMATIQUE,
        server_default=Category.INFORMATIQUE.value,
        index=True,
        nullable=False,
    )
    points: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        nullable=False,
        default=Decimal("2.00"),
    )
    source: Mapped[QuestionSource] = mapped_column(
        Enum(QuestionSource, name="question_source_enum", native_enum=False, length=20),
        nullable=False,
        default=QuestionSource.MANUAL,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
    )

    quiz: Mapped["Quiz"] = relationship(back_populates="questions")  # noqa: F821
    tentative_questions: Mapped[list["TentativeQuestion"]] = relationship(  # noqa: F821
        back_populates="question",
        cascade="all, delete-orphan",
    )
