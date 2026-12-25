"""User ORM model."""

from datetime import UTC, datetime

from sqlalchemy import DateTime, Enum, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import UserRole


class User(Base):
    """Registered platform user (Enseignant or Etudiant)."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(
        Enum(UserRole, name="user_role_enum", native_enum=False, length=20),
        nullable=False,
    )
    avatar_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    bio: Mapped[str | None] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
    )

    quizzes: Mapped[list["Quiz"]] = relationship(  # noqa: F821
        back_populates="creator",
        cascade="all, delete-orphan",
    )
    tentatives: Mapped[list["Tentative"]] = relationship(  # noqa: F821
        back_populates="student",
        cascade="all, delete-orphan",
    )
    import_reports: Mapped[list["ImportReport"]] = relationship(  # noqa: F821
        back_populates="creator",
    )
