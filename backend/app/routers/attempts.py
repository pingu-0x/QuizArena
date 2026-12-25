"""Student quiz attempts router (start, submit, view results)."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_role
from app.models.enums import UserRole
from app.models.user import User
from app.schemas.attempt import (
    AttemptResultResponse,
    StartAttemptResponse,
    StudentAttemptSummary,
    SubmitAttemptRequest,
)
from app.services.attempt_service import AttemptService

router = APIRouter(prefix="/api/v1", tags=["Attempts"])


@router.post(
    "/quizzes/{quiz_id}/start",
    response_model=StartAttemptResponse,
    status_code=status.HTTP_201_CREATED,
)
def start_quiz_attempt(
    quiz_id: int,
    student: User = Depends(require_role(UserRole.ETUDIANT)),
    db: Session = Depends(get_db),
) -> StartAttemptResponse:
    return AttemptService(db).start_attempt(quiz_id, student)


@router.get("/attempts/me", response_model=list[StudentAttemptSummary])
def list_my_attempts(
    student: User = Depends(require_role(UserRole.ETUDIANT)),
    db: Session = Depends(get_db),
) -> list[StudentAttemptSummary]:
    return AttemptService(db).list_my_attempts(student)


@router.post("/attempts/{attempt_id}/submit", response_model=AttemptResultResponse)
def submit_quiz_attempt(
    attempt_id: int,
    payload: SubmitAttemptRequest,
    student: User = Depends(require_role(UserRole.ETUDIANT)),
    db: Session = Depends(get_db),
) -> AttemptResultResponse:
    return AttemptService(db).submit_attempt(attempt_id, student, payload)


@router.get("/attempts/{attempt_id}", response_model=AttemptResultResponse)
def get_quiz_attempt(
    attempt_id: int,
    student: User = Depends(require_role(UserRole.ETUDIANT)),
    db: Session = Depends(get_db),
) -> AttemptResultResponse:
    return AttemptService(db).get_attempt(attempt_id, student)
