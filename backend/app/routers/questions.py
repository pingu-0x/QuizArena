"""Question management, teacher question bank, dirty CSV/JSON bulk import, and OpenTDB router."""

from fastapi import APIRouter, Depends, File, Query, Response, UploadFile, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_role
from app.models.enums import Category, Difficulty, UserRole
from app.models.user import User
from app.schemas.import_report import ImportReportResponse, OpenTdbImportResponse
from app.schemas.question import (
    BulkDeleteQuestionsRequest,
    BulkDeleteQuestionsResponse,
    QuestionBankItemResponse,
    QuestionCreateRequest,
    QuestionTeacherResponse,
)
from app.services.import_service import ImportService
from app.services.question_service import QuestionService

router = APIRouter(prefix="/api/v1", tags=["Questions & Imports"])


@router.get("/questions", response_model=list[QuestionBankItemResponse])
def list_teacher_question_bank(
    category: Category | None = Query(default=None),
    difficulty: Difficulty | None = Query(default=None),
    quiz_id: int | None = Query(default=None),
    search: str | None = Query(default=None),
    teacher: User = Depends(require_role(UserRole.ENSEIGNANT)),
    db: Session = Depends(get_db),
) -> list[QuestionBankItemResponse]:
    return QuestionService(db).list_question_bank(
        teacher=teacher,
        category=category,
        difficulty=difficulty,
        quiz_id=quiz_id,
        search=search,
    )


@router.post("/questions/bulk-delete", response_model=BulkDeleteQuestionsResponse)
def bulk_delete_questions(
    payload: BulkDeleteQuestionsRequest,
    teacher: User = Depends(require_role(UserRole.ENSEIGNANT)),
    db: Session = Depends(get_db),
) -> BulkDeleteQuestionsResponse:
    return QuestionService(db).bulk_delete_questions(payload.question_ids, teacher)


@router.get("/quizzes/{quiz_id}/questions", response_model=list[QuestionTeacherResponse])
def list_quiz_questions(
    quiz_id: int,
    teacher: User = Depends(require_role(UserRole.ENSEIGNANT)),
    db: Session = Depends(get_db),
) -> list[QuestionTeacherResponse]:
    return QuestionService(db).list_questions(quiz_id, teacher)


@router.post(
    "/quizzes/{quiz_id}/questions",
    response_model=QuestionTeacherResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_quiz_question(
    quiz_id: int,
    payload: QuestionCreateRequest,
    teacher: User = Depends(require_role(UserRole.ENSEIGNANT)),
    db: Session = Depends(get_db),
) -> QuestionTeacherResponse:
    return QuestionService(db).create_question(quiz_id, payload, teacher)


@router.delete("/questions/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question(
    question_id: int,
    teacher: User = Depends(require_role(UserRole.ENSEIGNANT)),
    db: Session = Depends(get_db),
) -> Response:
    QuestionService(db).delete_question(question_id, teacher)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/quizzes/{quiz_id}/questions/import", response_model=ImportReportResponse)
async def import_quiz_questions(
    quiz_id: int,
    file: UploadFile = File(...),
    teacher: User = Depends(require_role(UserRole.ENSEIGNANT)),
    db: Session = Depends(get_db),
) -> ImportReportResponse:
    raw_bytes = await file.read()
    return ImportService(db).import_from_file(
        quiz_id=quiz_id,
        teacher=teacher,
        filename=file.filename or "upload.csv",
        raw_bytes=raw_bytes,
    )


@router.post("/quizzes/{quiz_id}/questions/import-opentdb", response_model=OpenTdbImportResponse)
def import_quiz_questions_opentdb(
    quiz_id: int,
    amount: int = Query(default=5, ge=1, le=50),
    category: int | None = Query(default=None),
    difficulty: str | None = Query(default=None),
    teacher: User = Depends(require_role(UserRole.ENSEIGNANT)),
    db: Session = Depends(get_db),
) -> OpenTdbImportResponse:
    return ImportService(db).import_from_opentdb(
        quiz_id=quiz_id,
        teacher=teacher,
        amount=amount,
        category=category,
        difficulty=difficulty,
    )
