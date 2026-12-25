"""Tentative (Attempt) repository for ORM data access."""

from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models.enums import Category, TentativeStatus
from app.models.quiz import Quiz
from app.models.tentative import Tentative, TentativeQuestion


class TentativeRepository:
    """Handles persistence operations for Tentative and TentativeQuestion entities."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, tentative_id: int) -> Tentative | None:
        stmt = (
            select(Tentative)
            .where(Tentative.id == tentative_id)
            .options(
                joinedload(Tentative.quiz),
                joinedload(Tentative.student),
                selectinload(Tentative.tentative_questions).joinedload(TentativeQuestion.question),
            )
        )
        return self.db.scalar(stmt)

    def get_active_attempt(self, quiz_id: int, student_id: int) -> Tentative | None:
        stmt = (
            select(Tentative)
            .where(
                Tentative.quiz_id == quiz_id,
                Tentative.student_id == student_id,
                Tentative.status == TentativeStatus.EN_COURS,
            )
            .options(
                joinedload(Tentative.quiz),
                selectinload(Tentative.tentative_questions).joinedload(TentativeQuestion.question),
            )
            .order_by(Tentative.started_at.desc())
        )
        return self.db.scalar(stmt)

    def list_by_student(self, student_id: int) -> list[Tentative]:
        stmt = (
            select(Tentative)
            .where(Tentative.student_id == student_id)
            .options(joinedload(Tentative.quiz))
            .order_by(Tentative.started_at.desc(), Tentative.id.desc())
        )
        return list(self.db.scalars(stmt).all())

    def list_by_student_with_details(self, student_id: int) -> list[Tentative]:
        """Load student attempts with quiz and question count snapshots (zero N+1)."""
        stmt = (
            select(Tentative)
            .where(Tentative.student_id == student_id)
            .options(
                joinedload(Tentative.quiz),
                selectinload(Tentative.tentative_questions),
            )
            .order_by(Tentative.started_at.desc(), Tentative.id.desc())
        )
        return list(self.db.scalars(stmt).all())

    def list_graded_published(self, category: Category | None = None) -> list[Tentative]:
        """Load graded attempts across published quizzes for global/category leaderboards."""
        stmt = (
            select(Tentative)
            .join(Quiz, Tentative.quiz_id == Quiz.id)
            .where(
                Quiz.is_published.is_(True),
                Tentative.status == TentativeStatus.CORRIGEE,
                Tentative.score.is_not(None),
            )
            .options(joinedload(Tentative.student), joinedload(Tentative.quiz))
            .order_by(Tentative.score.desc(), Tentative.submitted_at.asc())
        )
        if category is not None:
            stmt = stmt.where(Quiz.category == category)
        return list(self.db.scalars(stmt).all())

    def list_by_quiz(self, quiz_id: int) -> list[Tentative]:
        stmt = (
            select(Tentative)
            .where(Tentative.quiz_id == quiz_id)
            .options(joinedload(Tentative.student))
            .order_by(Tentative.started_at.desc())
        )
        return list(self.db.scalars(stmt).all())

    def list_leaderboard(self, quiz_id: int) -> list[Tentative]:
        """Return graded attempts ordered by score DESC, submitted_at ASC."""
        stmt = (
            select(Tentative)
            .where(
                Tentative.quiz_id == quiz_id,
                Tentative.status == TentativeStatus.CORRIGEE,
                Tentative.score.is_not(None),
            )
            .options(joinedload(Tentative.student))
            .order_by(Tentative.score.desc(), Tentative.submitted_at.asc(), Tentative.id.asc())
        )
        return list(self.db.scalars(stmt).all())

    def get_student_total_points(self, student_id: int) -> Decimal:
        """Compute total graded score points for a student via a single indexed aggregate query."""
        stmt = select(func.coalesce(func.sum(Tentative.score), 0)).where(
            Tentative.student_id == student_id,
            Tentative.status == TentativeStatus.CORRIGEE,
            Tentative.score.is_not(None),
        )
        total = self.db.scalar(stmt)
        return Decimal(str(total or 0)).quantize(Decimal("0.01"))

    def create_with_questions(
        self,
        tentative: Tentative,
        question_ids: list[int],
    ) -> Tentative:
        self.db.add(tentative)
        self.db.flush()
        for idx, q_id in enumerate(question_ids):
            self.db.add(
                TentativeQuestion(
                    tentative_id=tentative.id,
                    question_id=q_id,
                    order_index=idx,
                )
            )
        self.db.flush()
        return self.get_by_id(tentative.id)  # type: ignore[return-value]
