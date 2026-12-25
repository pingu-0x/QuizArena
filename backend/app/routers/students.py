"""Student profile and progress analytics router (strict student ownership)."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_role
from app.models.enums import UserRole
from app.models.user import User
from app.schemas.student import StudentStatsResponse
from app.services.student_service import StudentService

router = APIRouter(prefix="/api/v1/students", tags=["Students"])


@router.get("/me/stats", response_model=StudentStatsResponse)
def get_my_student_stats(
    student: User = Depends(require_role(UserRole.ETUDIANT)),
    db: Session = Depends(get_db),
) -> StudentStatsResponse:
    return StudentService(db).get_my_stats(student)
