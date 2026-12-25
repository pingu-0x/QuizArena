"""Bulk question import (dirty CSV/JSON) and Open Trivia DB external integration."""

import html
import random
from decimal import Decimal
from typing import Any

import httpx
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import BadRequestError, ExternalServiceError
from app.models.enums import Difficulty, QuestionSource
from app.models.import_report import ImportReport
from app.models.question import Question
from app.models.user import User
from app.repositories.import_report_repository import ImportReportRepository
from app.repositories.question_repository import QuestionRepository
from app.schemas.import_report import (
    ImportReportResponse,
    OpenTdbImportResponse,
    RejectedRowDetail,
)
from app.services.grading_engine import validate_qcm_payload
from app.services.import_parser import parse_dirty_csv, parse_dirty_json
from app.services.quiz_service import QuizService

_OPENTDB_DIFFICULTY_TO_DOMAIN: dict[str, Difficulty] = {
    "easy": Difficulty.FACILE,
    "medium": Difficulty.MOYEN,
    "hard": Difficulty.DIFFICILE,
}

_DOMAIN_TO_OPENTDB_DIFFICULTY: dict[str, str] = {
    "facile": "easy",
    "easy": "easy",
    "moyen": "medium",
    "medium": "medium",
    "difficile": "hard",
    "hard": "hard",
}


class ImportService:
    """Orchestrates bulk dirty file imports and OpenTDB imports with persistent audit reports."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.quiz_service = QuizService(db)
        self.question_repo = QuestionRepository(db)
        self.report_repo = ImportReportRepository(db)

    def import_from_file(
        self,
        quiz_id: int,
        teacher: User,
        filename: str,
        raw_bytes: bytes,
    ) -> ImportReportResponse:
        quiz = self.quiz_service.get_owned_quiz_or_raise(quiz_id, teacher)

        safe_filename = (filename or "upload").strip()
        lower_name = safe_filename.lower()
        if lower_name.endswith(".csv"):
            source = QuestionSource.CSV
            text_content = raw_bytes.decode("utf-8", errors="replace")
            batch = parse_dirty_csv(text_content)
        elif lower_name.endswith(".json"):
            source = QuestionSource.JSON
            text_content = raw_bytes.decode("utf-8", errors="replace")
            batch = parse_dirty_json(text_content)
        else:
            raise BadRequestError(
                "Unsupported file type. Please upload a .csv or .json file.",
                code="UNSUPPORTED_FILE_TYPE",
            )

        new_questions = [
            Question(
                quiz_id=quiz_id,
                text=item.text,
                choices_json=item.choices,
                correct_index=item.correct_index,
                difficulty=item.difficulty,
                category=item.category or quiz.category,
                points=item.points,
                source=source,
            )
            for item in batch.accepted
        ]
        created = self.question_repo.bulk_create(new_questions) if new_questions else []
        accepted_ids = [q.id for q in created]

        rejected_dicts = [
            {
                "line_number": row.line_number,
                "raw_content": row.raw_content,
                "error_reason": row.error_reason,
            }
            for row in batch.rejected
        ]

        report = ImportReport(
            quiz_id=quiz_id,
            filename=safe_filename,
            total_rows=batch.total_rows,
            accepted_count=len(accepted_ids),
            rejected_count=len(rejected_dicts),
            rejected_details_json=rejected_dicts,
            created_by_id=teacher.id,
        )
        self.report_repo.create(report)
        self.db.commit()

        return ImportReportResponse(
            report_id=report.id,
            quiz_id=quiz_id,
            filename=report.filename,
            total_rows=report.total_rows,
            accepted_count=report.accepted_count,
            rejected_count=report.rejected_count,
            rejected_rows=[RejectedRowDetail(**r) for r in rejected_dicts],
            accepted_ids=accepted_ids,
            created_at=report.created_at,
        )

    def import_from_opentdb(
        self,
        quiz_id: int,
        teacher: User,
        amount: int = 5,
        category: int | None = None,
        difficulty: str | None = None,
    ) -> OpenTdbImportResponse:
        quiz = self.quiz_service.get_owned_quiz_or_raise(quiz_id, teacher)

        if amount < 1 or amount > 50:
            raise BadRequestError("amount must be between 1 and 50.", code="INVALID_AMOUNT")

        params: dict[str, Any] = {"amount": amount, "type": "multiple"}
        if category is not None:
            params["category"] = category
        if difficulty:
            mapped_diff = _DOMAIN_TO_OPENTDB_DIFFICULTY.get(difficulty.strip().lower())
            if not mapped_diff:
                raise BadRequestError(
                    "Invalid OpenTDB difficulty (use easy/medium/hard or FACILE/MOYEN/DIFFICILE).",
                    code="INVALID_DIFFICULTY",
                )
            params["difficulty"] = mapped_diff

        settings = get_settings()
        try:
            with httpx.Client(timeout=settings.OPEN_TRIVIA_TIMEOUT_SECONDS) as client:
                response = client.get(settings.OPEN_TRIVIA_BASE_URL, params=params)
                response.raise_for_status()
                payload = response.json()
        except httpx.TimeoutException as exc:
            raise ExternalServiceError(
                "Open Trivia DB timed out after 5 seconds. Please try again later.",
                code="OPENTDB_TIMEOUT",
            ) from exc
        except (httpx.HTTPError, ValueError) as exc:
            raise ExternalServiceError(
                "Open Trivia DB is currently unavailable or returned an invalid response.",
                code="OPENTDB_UNAVAILABLE",
            ) from exc

        response_code = payload.get("response_code")
        if response_code != 0:
            raise ExternalServiceError(
                f"Open Trivia DB could not fulfill the request (response_code={response_code}). "
                "Try reducing the amount or changing category/difficulty.",
                code="OPENTDB_NO_RESULTS",
            )

        raw_results = payload.get("results", [])
        rng = random.SystemRandom()
        new_questions: list[Question] = []

        for item in raw_results:
            q_text = html.unescape(str(item.get("question", ""))).strip()
            correct_answer = html.unescape(str(item.get("correct_answer", ""))).strip()
            incorrect_raw = item.get("incorrect_answers", [])
            incorrect_answers = [html.unescape(str(ans)).strip() for ans in incorrect_raw]

            if len(incorrect_answers) != 3:
                continue

            choices = [correct_answer, *incorrect_answers]
            rng.shuffle(choices)
            correct_index = choices.index(correct_answer)

            try:
                cleaned_text, cleaned_choices, validated_idx = validate_qcm_payload(
                    text=q_text,
                    choices=choices,
                    correct_index=correct_index,
                )
            except ValueError:
                continue

            raw_diff = str(item.get("difficulty", "medium")).lower()
            domain_diff = _OPENTDB_DIFFICULTY_TO_DOMAIN.get(raw_diff, Difficulty.MOYEN)

            new_questions.append(
                Question(
                    quiz_id=quiz_id,
                    text=cleaned_text,
                    choices_json=cleaned_choices,
                    correct_index=validated_idx,
                    difficulty=domain_diff,
                    category=quiz.category,
                    points=Decimal("2.00"),
                    source=QuestionSource.OPENTDB,
                )
            )

        created = self.question_repo.bulk_create(new_questions) if new_questions else []
        self.db.commit()

        return OpenTdbImportResponse(
            quiz_id=quiz_id,
            imported_count=len(created),
            accepted_ids=[q.id for q in created],
        )
