"""Quiz ORM model."""

from datetime import UTC, datetime
from decimal import Decimal

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import Category


class Quiz(Base):
    """Timed quiz configuration owned by an Enseignant."""

    __tablename__ = "quizzes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    category: Mapped[Category] = mapped_column(
        Enum(Category, name="category_enum", native_enum=False, length=30),
        default=Category.INFORMATIQUE,
        server_default=Category.INFORMATIQUE.value,
        index=True,
        nullable=False,
    )
    duration_max_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=300)
    network_margin_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=5)
    correct_points: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        nullable=False,
        default=Decimal("2.00"),
    )
    wrong_points: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        nullable=False,
        default=Decimal("-0.50"),
    )
    facile_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    moyen_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    difficile_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_by_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    is_published: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
    )

    creator: Mapped["User"] = relationship(back_populates="quizzes")  # noqa: F821
    questions: Mapped[list["Question"]] = relationship(  # noqa: F821
        back_populates="quiz",
        cascade="all, delete-orphan",
    )
    tentatives: Mapped[list["Tentative"]] = relationship(  # noqa: F821
        back_populates="quiz",
        cascade="all, delete-orphan",
    )
    import_reports: Mapped[list["ImportReport"]] = relationship(  # noqa: F821
        back_populates="quiz",
        cascade="all, delete-orphan",
    )
