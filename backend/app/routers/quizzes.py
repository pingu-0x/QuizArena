"""Quiz CRUD, category catalog, leaderboard, and statistics router."""

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_role
from app.models.enums import Category, UserRole
from app.models.user import User
from app.schemas.attempt import GlobalLeaderboardEntry, LeaderboardEntry, QuizStatsResponse
from app.schemas.quiz import (
    CategoryInfoResponse,
    QuizCreateRequest,
    QuizResponse,
    QuizUpdateRequest,
)
from app.services.attempt_service import AttemptService
from app.services.quiz_service import QuizService

router = APIRouter(prefix="/api/v1", tags=["Quizzes & Categories"])


@router.get("/categories", response_model=list[CategoryInfoResponse])
def list_categories() -> list[CategoryInfoResponse]:
    return QuizService.list_categories()


@router.get("/leaderboard", response_model=list[GlobalLeaderboardEntry])
def get_global_leaderboard(
    category: Category | None = Query(default=None),
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[GlobalLeaderboardEntry]:
    return AttemptService(db).get_global_leaderboard(category=category)


@router.get("/quizzes", response_model=list[QuizResponse])
def list_quizzes(
    category: Category | None = Query(default=None),
    search: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[QuizResponse]:
    return QuizService(db).list_quizzes(current_user, category=category, search=search)


@router.post("/quizzes", response_model=QuizResponse, status_code=status.HTTP_201_CREATED)
def create_quiz(
    payload: QuizCreateRequest,
    teacher: User = Depends(require_role(UserRole.ENSEIGNANT)),
    db: Session = Depends(get_db),
) -> QuizResponse:
    return QuizService(db).create_quiz(payload, teacher)


@router.get("/quizzes/{quiz_id}", response_model=QuizResponse)
def get_quiz(
    quiz_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> QuizResponse:
    return QuizService(db).get_quiz(quiz_id, current_user)


@router.put("/quizzes/{quiz_id}", response_model=QuizResponse)
def update_quiz(
    quiz_id: int,
    payload: QuizUpdateRequest,
    teacher: User = Depends(require_role(UserRole.ENSEIGNANT)),
    db: Session = Depends(get_db),
) -> QuizResponse:
    return QuizService(db).update_quiz(quiz_id, payload, teacher)


@router.delete("/quizzes/{quiz_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_quiz(
    quiz_id: int,
    teacher: User = Depends(require_role(UserRole.ENSEIGNANT)),
    db: Session = Depends(get_db),
) -> Response:
    QuizService(db).delete_quiz(quiz_id, teacher)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/quizzes/{quiz_id}/leaderboard", response_model=list[LeaderboardEntry])
def get_quiz_leaderboard(
    quiz_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[LeaderboardEntry]:
    return AttemptService(db).get_leaderboard(quiz_id, current_user)


@router.get("/quizzes/{quiz_id}/stats", response_model=QuizStatsResponse)
def get_quiz_stats(
    quiz_id: int,
    teacher: User = Depends(require_role(UserRole.ENSEIGNANT)),
    db: Session = Depends(get_db),
) -> QuizStatsResponse:
    return AttemptService(db).get_quiz_stats(quiz_id, teacher)
