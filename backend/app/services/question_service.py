"""Question CRUD and teacher question bank business logic (teacher-only access)."""

from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenError, NotFoundError
from app.models.enums import Category, Difficulty, QuestionSource
from app.models.question import Question
from app.models.user import User
from app.repositories.question_repository import QuestionRepository
from app.schemas.question import (
    BulkDeleteQuestionsResponse,
    QuestionBankItemResponse,
    QuestionCreateRequest,
    QuestionTeacherResponse,
)
from app.services.quiz_service import QuizService


class QuestionService:
    """Handles manual creation, listing, question bank filtering, and deletion."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.question_repo = QuestionRepository(db)
        self.quiz_service = QuizService(db)

    @staticmethod
    def to_teacher_response(question: Question) -> QuestionTeacherResponse:
        return QuestionTeacherResponse(
            id=question.id,
            quiz_id=question.quiz_id,
            text=question.text,
            choices=list(question.choices_json),
            correct_index=question.correct_index,
            difficulty=question.difficulty,
            category=question.category,
            points=question.points,
            source=question.source,
            created_at=question.created_at,
        )

    @staticmethod
    def to_bank_item(question: Question) -> QuestionBankItemResponse:
        return QuestionBankItemResponse(
            id=question.id,
            quiz_id=question.quiz_id,
            quiz_title=question.quiz.title,
            text=question.text,
            choices=list(question.choices_json),
            correct_index=question.correct_index,
            difficulty=question.difficulty,
            category=question.category,
            points=question.points,
            source=question.source,
            created_at=question.created_at,
        )

    def list_questions(self, quiz_id: int, teacher: User) -> list[QuestionTeacherResponse]:
        self.quiz_service.get_owned_quiz_or_raise(quiz_id, teacher)
        questions = self.question_repo.list_by_quiz(quiz_id)
        return [self.to_teacher_response(q) for q in questions]

    def list_question_bank(
        self,
        teacher: User,
        category: Category | None = None,
        difficulty: Difficulty | None = None,
        quiz_id: int | None = None,
        search: str | None = None,
    ) -> list[QuestionBankItemResponse]:
        questions = self.question_repo.list_by_teacher_bank(
            teacher_id=teacher.id,
            category=category,
            difficulty=difficulty,
            quiz_id=quiz_id,
            search=search,
        )
        return [self.to_bank_item(q) for q in questions]

    def create_question(
        self,
        quiz_id: int,
        payload: QuestionCreateRequest,
        teacher: User,
    ) -> QuestionTeacherResponse:
        quiz = self.quiz_service.get_owned_quiz_or_raise(quiz_id, teacher)
        question = Question(
            quiz_id=quiz_id,
            text=payload.text,
            choices_json=payload.choices,
            correct_index=payload.correct_index,
            difficulty=payload.difficulty,
            category=payload.category or quiz.category,
            points=payload.points,
            source=QuestionSource.MANUAL,
        )
        self.question_repo.create(question)
        self.db.commit()
        return self.to_teacher_response(question)

    def delete_question(self, question_id: int, teacher: User) -> None:
        question = self.question_repo.get_by_id(question_id, with_quiz=True)
        if question is None:
            raise NotFoundError("Question not found.", code="QUESTION_NOT_FOUND")
        if question.quiz.created_by_id != teacher.id:
            raise ForbiddenError(
                "You can only delete questions belonging to your own quizzes.",
                code="QUIZ_OWNERSHIP_REQUIRED",
            )
        self.question_repo.delete(question)
        self.db.commit()

    def bulk_delete_questions(
        self,
        question_ids: list[int],
        teacher: User,
    ) -> BulkDeleteQuestionsResponse:
        owned = self.question_repo.list_owned_by_ids(teacher.id, question_ids)
        for question in owned:
            self.question_repo.delete(question)
        self.db.commit()
        return BulkDeleteQuestionsResponse(deleted_count=len(owned))
