"""Quiz repository for ORM data access."""

from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from app.models.enums import Category
from app.models.quiz import Quiz


class QuizRepository:
    """Handles persistence operations for Quiz entities."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, quiz_id: int, with_questions: bool = False) -> Quiz | None:
        stmt = select(Quiz).where(Quiz.id == quiz_id)
        if with_questions:
            stmt = stmt.options(selectinload(Quiz.questions))
        return self.db.scalar(stmt)

    def list_by_creator(
        self,
        creator_id: int,
        category: Category | None = None,
        search: str | None = None,
    ) -> list[Quiz]:
        stmt = (
            select(Quiz)
            .where(Quiz.created_by_id == creator_id)
            .options(selectinload(Quiz.questions))
        )
        if category is not None:
            stmt = stmt.where(Quiz.category == category)
        if search and search.strip():
            term = f"%{search.strip()}%"
            stmt = stmt.where(or_(Quiz.title.ilike(term), Quiz.description.ilike(term)))
        stmt = stmt.order_by(Quiz.created_at.desc(), Quiz.id.desc())
        return list(self.db.scalars(stmt).all())

    def list_published(
        self,
        category: Category | None = None,
        search: str | None = None,
    ) -> list[Quiz]:
        stmt = select(Quiz).where(Quiz.is_published.is_(True)).options(selectinload(Quiz.questions))
        if category is not None:
            stmt = stmt.where(Quiz.category == category)
        if search and search.strip():
            term = f"%{search.strip()}%"
            stmt = stmt.where(or_(Quiz.title.ilike(term), Quiz.description.ilike(term)))
        stmt = stmt.order_by(Quiz.created_at.desc(), Quiz.id.desc())
        return list(self.db.scalars(stmt).all())

    def create(self, quiz: Quiz) -> Quiz:
        self.db.add(quiz)
        self.db.flush()
        self.db.refresh(quiz)
        return quiz

    def delete(self, quiz: Quiz) -> None:
        self.db.delete(quiz)
        self.db.flush()
