"""Question repository for ORM data access."""

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.enums import Category, Difficulty
from app.models.question import Question
from app.models.quiz import Quiz


class QuestionRepository:
    """Handles persistence operations for Question entities."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, question_id: int, with_quiz: bool = False) -> Question | None:
        stmt = select(Question).where(Question.id == question_id)
        if with_quiz:
            stmt = stmt.options(joinedload(Question.quiz))
        return self.db.scalar(stmt)

    def list_by_quiz(self, quiz_id: int) -> list[Question]:
        stmt = select(Question).where(Question.quiz_id == quiz_id).order_by(Question.id.asc())
        return list(self.db.scalars(stmt).all())

    def list_by_teacher_bank(
        self,
        teacher_id: int,
        category: Category | None = None,
        difficulty: Difficulty | None = None,
        quiz_id: int | None = None,
        search: str | None = None,
    ) -> list[Question]:
        """List questions belonging strictly to quizzes owned by teacher_id (zero N+1)."""
        stmt = (
            select(Question)
            .join(Quiz, Question.quiz_id == Quiz.id)
            .where(Quiz.created_by_id == teacher_id)
            .options(joinedload(Question.quiz))
        )
        if category is not None:
            stmt = stmt.where(Question.category == category)
        if difficulty is not None:
            stmt = stmt.where(Question.difficulty == difficulty)
        if quiz_id is not None:
            stmt = stmt.where(Question.quiz_id == quiz_id)
        if search and search.strip():
            term = f"%{search.strip()}%"
            stmt = stmt.where(Question.text.ilike(term))
        stmt = stmt.order_by(Question.created_at.desc(), Question.id.desc())
        return list(self.db.scalars(stmt).all())

    def list_owned_by_ids(self, teacher_id: int, question_ids: list[int]) -> list[Question]:
        stmt = (
            select(Question)
            .join(Quiz, Question.quiz_id == Quiz.id)
            .where(Quiz.created_by_id == teacher_id, Question.id.in_(question_ids))
        )
        return list(self.db.scalars(stmt).all())

    def create(self, question: Question) -> Question:
        self.db.add(question)
        self.db.flush()
        self.db.refresh(question)
        return question

    def bulk_create(self, questions: list[Question]) -> list[Question]:
        self.db.add_all(questions)
        self.db.flush()
        for q in questions:
            self.db.refresh(q)
        return questions

    def delete(self, question: Question) -> None:
        self.db.delete(question)
        self.db.flush()
