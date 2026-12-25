"""Quiz management business logic with strict RBAC, categories, and ownership enforcement."""

from sqlalchemy.orm import Session

from app.core.exceptions import BadRequestError, ForbiddenError, NotFoundError
from app.models.enums import Category, Difficulty, UserRole
from app.models.quiz import Quiz
from app.models.user import User
from app.repositories.quiz_repository import QuizRepository
from app.schemas.quiz import (
    CategoryInfoResponse,
    QuestionPoolCounts,
    QuizCreateRequest,
    QuizResponse,
    QuizUpdateRequest,
)

CATEGORY_METADATA: list[CategoryInfoResponse] = [
    CategoryInfoResponse(
        value=Category.MATHEMATIQUES,
        label_fr="Mathematiques",
        label_en="Mathematics",
        label_ar="الرياضيات",
    ),
    CategoryInfoResponse(
        value=Category.PHYSIQUE,
        label_fr="Physique",
        label_en="Physics",
        label_ar="الفيزياء",
    ),
    CategoryInfoResponse(
        value=Category.CHIMIE,
        label_fr="Chimie",
        label_en="Chemistry",
        label_ar="الكيمياء",
    ),
    CategoryInfoResponse(
        value=Category.INFORMATIQUE,
        label_fr="Informatique",
        label_en="Computer Science",
        label_ar="المعلوماتية",
    ),
    CategoryInfoResponse(
        value=Category.PROGRAMMATION,
        label_fr="Programmation",
        label_en="Programming",
        label_ar="البرمجة",
    ),
    CategoryInfoResponse(
        value=Category.IA,
        label_fr="Intelligence Artificielle",
        label_en="Artificial Intelligence",
        label_ar="الذكاء الاصطناعي",
    ),
    CategoryInfoResponse(
        value=Category.CYBERSECURITE,
        label_fr="Cybersecurite",
        label_en="Cybersecurity",
        label_ar="الأمن السيبراني",
    ),
    CategoryInfoResponse(
        value=Category.RESEAUX,
        label_fr="Reseaux",
        label_en="Networks",
        label_ar="الشبكات",
    ),
    CategoryInfoResponse(
        value=Category.BASES_DE_DONNEES,
        label_fr="Bases de donnees",
        label_en="Databases",
        label_ar="قواعد البيانات",
    ),
    CategoryInfoResponse(
        value=Category.ANGLAIS,
        label_fr="Anglais",
        label_en="English",
        label_ar="الإنجليزية",
    ),
    CategoryInfoResponse(
        value=Category.CULTURE_GENERALE,
        label_fr="Culture generale",
        label_en="General Knowledge",
        label_ar="الثقافة العامة",
    ),
]


class QuizService:
    """Handles CRUD, category catalog, and visibility rules for quizzes."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.quiz_repo = QuizRepository(db)

    @staticmethod
    def list_categories() -> list[CategoryInfoResponse]:
        return list(CATEGORY_METADATA)

    @staticmethod
    def to_response(quiz: Quiz) -> QuizResponse:
        counts = {Difficulty.FACILE: 0, Difficulty.MOYEN: 0, Difficulty.DIFFICILE: 0}
        for q in quiz.questions:
            counts[q.difficulty] += 1

        pool = QuestionPoolCounts(
            FACILE=counts[Difficulty.FACILE],
            MOYEN=counts[Difficulty.MOYEN],
            DIFFICILE=counts[Difficulty.DIFFICILE],
            total=len(quiz.questions),
        )
        total_quota = quiz.facile_count + quiz.moyen_count + quiz.difficile_count
        can_start = (
            total_quota > 0
            and counts[Difficulty.FACILE] >= quiz.facile_count
            and counts[Difficulty.MOYEN] >= quiz.moyen_count
            and counts[Difficulty.DIFFICILE] >= quiz.difficile_count
        )
        return QuizResponse(
            id=quiz.id,
            title=quiz.title,
            description=quiz.description,
            category=quiz.category,
            duration_max_seconds=quiz.duration_max_seconds,
            network_margin_seconds=quiz.network_margin_seconds,
            correct_points=quiz.correct_points,
            wrong_points=quiz.wrong_points,
            facile_count=quiz.facile_count,
            moyen_count=quiz.moyen_count,
            difficile_count=quiz.difficile_count,
            created_by_id=quiz.created_by_id,
            is_published=quiz.is_published,
            created_at=quiz.created_at,
            available_questions=pool,
            can_start=can_start,
        )

    def get_owned_quiz_or_raise(
        self,
        quiz_id: int,
        teacher: User,
        with_questions: bool = False,
    ) -> Quiz:
        quiz = self.quiz_repo.get_by_id(quiz_id, with_questions=with_questions)
        if quiz is None:
            raise NotFoundError("Quiz not found.", code="QUIZ_NOT_FOUND")
        if quiz.created_by_id != teacher.id:
            raise ForbiddenError(
                "You can only manage quizzes you created.",
                code="QUIZ_OWNERSHIP_REQUIRED",
            )
        return quiz

    def list_quizzes(
        self,
        current_user: User,
        category: Category | None = None,
        search: str | None = None,
    ) -> list[QuizResponse]:
        if current_user.role == UserRole.ENSEIGNANT:
            quizzes = self.quiz_repo.list_by_creator(
                current_user.id,
                category=category,
                search=search,
            )
        else:
            quizzes = self.quiz_repo.list_published(
                category=category,
                search=search,
            )
        return [self.to_response(q) for q in quizzes]

    def get_quiz(self, quiz_id: int, current_user: User) -> QuizResponse:
        quiz = self.quiz_repo.get_by_id(quiz_id, with_questions=True)
        if quiz is None:
            raise NotFoundError("Quiz not found.", code="QUIZ_NOT_FOUND")

        if current_user.role == UserRole.ENSEIGNANT:
            if quiz.created_by_id != current_user.id:
                raise ForbiddenError(
                    "You can only access quizzes you created.",
                    code="QUIZ_OWNERSHIP_REQUIRED",
                )
        elif not quiz.is_published:
            raise NotFoundError("Quiz not found.", code="QUIZ_NOT_FOUND")

        return self.to_response(quiz)

    def create_quiz(self, payload: QuizCreateRequest, teacher: User) -> QuizResponse:
        quiz = Quiz(
            title=payload.title.strip(),
            description=payload.description.strip(),
            category=payload.category,
            duration_max_seconds=payload.duration_max_seconds,
            network_margin_seconds=payload.network_margin_seconds,
            correct_points=payload.correct_points,
            wrong_points=payload.wrong_points,
            facile_count=payload.facile_count,
            moyen_count=payload.moyen_count,
            difficile_count=payload.difficile_count,
            created_by_id=teacher.id,
            is_published=payload.is_published,
        )
        self.quiz_repo.create(quiz)
        self.db.commit()
        refreshed = self.quiz_repo.get_by_id(quiz.id, with_questions=True)
        return self.to_response(refreshed or quiz)

    def update_quiz(self, quiz_id: int, payload: QuizUpdateRequest, teacher: User) -> QuizResponse:
        quiz = self.get_owned_quiz_or_raise(quiz_id, teacher, with_questions=True)

        update_data = payload.model_dump(exclude_unset=True)
        for field_name, value in update_data.items():
            if isinstance(value, str):
                value = value.strip()
            setattr(quiz, field_name, value)

        if (quiz.facile_count + quiz.moyen_count + quiz.difficile_count) <= 0:
            raise BadRequestError(
                "Total difficulty quotas must be greater than zero.",
                code="INVALID_QUOTAS",
            )

        self.db.commit()
        self.db.refresh(quiz)
        return self.to_response(quiz)

    def delete_quiz(self, quiz_id: int, teacher: User) -> None:
        quiz = self.get_owned_quiz_or_raise(quiz_id, teacher)
        self.quiz_repo.delete(quiz)
        self.db.commit()
