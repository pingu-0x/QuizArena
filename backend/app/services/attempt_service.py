"""Attempt lifecycle, server-side anti-cheat chrono, grading, leaderboard, and stats."""

from datetime import UTC, datetime
from decimal import ROUND_HALF_UP, Decimal

from sqlalchemy.orm import Session

from app.core.exceptions import BadRequestError, ConflictError, ForbiddenError, NotFoundError
from app.models.enums import Category, TentativeStatus, UserRole
from app.models.tentative import Tentative
from app.models.user import User
from app.repositories.quiz_repository import QuizRepository
from app.repositories.tentative_repository import TentativeRepository
from app.schemas.attempt import (
    AttemptResultResponse,
    GlobalLeaderboardEntry,
    LeaderboardEntry,
    QuestionBreakdownItem,
    QuizStatsResponse,
    StartAttemptResponse,
    StudentAttemptSummary,
    SubmitAttemptRequest,
)
from app.schemas.question import QuestionStudentResponse
from app.services.grading_engine import (
    TWO_PLACES,
    calculate_weighted_score,
    compute_deadline,
    draw_stratified_questions,
    ensure_utc,
    is_submission_on_time,
    sanitize_question_for_student,
)
from app.services.quiz_service import QuizService


class AttemptService:
    """Manages student quiz attempts with server-side anti-cheat enforcement."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.quiz_repo = QuizRepository(db)
        self.tentative_repo = TentativeRepository(db)
        self.quiz_service = QuizService(db)

    def start_attempt(self, quiz_id: int, student: User) -> StartAttemptResponse:
        quiz = self.quiz_repo.get_by_id(quiz_id, with_questions=True)
        if quiz is None or not quiz.is_published:
            raise NotFoundError("Published quiz not found.", code="QUIZ_NOT_FOUND")

        server_now = datetime.now(UTC)

        # Resume existing in-progress tentative without reshuffling or leaking answers
        existing = self.tentative_repo.get_active_attempt(quiz_id=quiz.id, student_id=student.id)
        if existing is not None:
            return self._build_start_response(existing, server_now)

        # Validate question pool and perform stratified random draw
        try:
            drawn_questions = draw_stratified_questions(
                questions=quiz.questions,
                facile_count=quiz.facile_count,
                moyen_count=quiz.moyen_count,
                difficile_count=quiz.difficile_count,
            )
        except ValueError as exc:
            raise BadRequestError(str(exc), code="INSUFFICIENT_QUESTIONS") from exc

        deadline_at = compute_deadline(
            started_at=server_now,
            duration_max_seconds=quiz.duration_max_seconds,
            network_margin_seconds=quiz.network_margin_seconds,
        )

        tentative = Tentative(
            quiz_id=quiz.id,
            student_id=student.id,
            started_at=server_now,
            deadline_at=deadline_at,
            status=TentativeStatus.EN_COURS,
        )
        created = self.tentative_repo.create_with_questions(
            tentative=tentative,
            question_ids=[q.id for q in drawn_questions],
        )
        self.db.commit()

        return self._build_start_response(created, server_now)

    def submit_attempt(
        self,
        attempt_id: int,
        student: User,
        payload: SubmitAttemptRequest,
    ) -> AttemptResultResponse:
        tentative = self.tentative_repo.get_by_id(attempt_id)
        if tentative is None:
            raise NotFoundError("Attempt not found.", code="ATTEMPT_NOT_FOUND")

        if tentative.student_id != student.id:
            raise ForbiddenError(
                "You can only submit your own quiz attempt.",
                code="ATTEMPT_OWNERSHIP_REQUIRED",
            )

        # Enforce idempotency: already submitted/graded/rejected attempts cannot be re-submitted
        if tentative.status != TentativeStatus.EN_COURS:
            raise ConflictError(
                f"This attempt has already been finalized (status={tentative.status.value}).",
                code="ATTEMPT_ALREADY_FINALIZED",
            )

        server_now = datetime.now(UTC)
        quiz = tentative.quiz

        # Recompute deadline strictly server-side from started_at + duration + margin
        if not is_submission_on_time(
            started_at=tentative.started_at,
            submitted_at=server_now,
            duration_max_seconds=quiz.duration_max_seconds,
            network_margin_seconds=quiz.network_margin_seconds,
        ):
            tentative.submitted_at = server_now
            tentative.status = TentativeStatus.REJETEE
            tentative.rejection_reason = "TIME_EXCEEDED"
            self.db.commit()
            raise ConflictError(
                "Submission rejected: server-side time limit exceeded.",
                code="TIME_EXCEEDED",
            )

        # Transition EN_COURS -> SOUMISE -> CORRIGEE
        tentative.submitted_at = server_now
        tentative.status = TentativeStatus.SOUMISE

        submitted_map: dict[int, int | None] = {
            item.question_id: item.selected_index for item in payload.answers
        }
        answer_key: dict[int, int] = {
            tq.question_id: tq.question.correct_index for tq in tentative.tentative_questions
        }

        outcome = calculate_weighted_score(
            answer_key=answer_key,
            submitted_answers=submitted_map,
            correct_points=Decimal(quiz.correct_points),
            wrong_points=Decimal(quiz.wrong_points),
        )

        for tq in tentative.tentative_questions:
            graded = outcome.details[tq.question_id]
            tq.selected_index = graded.selected_index
            tq.is_correct = graded.is_correct

        tentative.score = outcome.total_score
        tentative.status = TentativeStatus.CORRIGEE
        self.db.commit()

        return self._build_result_response(tentative)

    def get_attempt(self, attempt_id: int, student: User) -> AttemptResultResponse:
        tentative = self.tentative_repo.get_by_id(attempt_id)
        if tentative is None:
            raise NotFoundError("Attempt not found.", code="ATTEMPT_NOT_FOUND")
        if tentative.student_id != student.id:
            raise ForbiddenError(
                "You can only view your own attempt results.",
                code="ATTEMPT_OWNERSHIP_REQUIRED",
            )
        return self._build_result_response(tentative)

    def list_my_attempts(self, student: User) -> list[StudentAttemptSummary]:
        tentatives = self.tentative_repo.list_by_student(student.id)
        return [
            StudentAttemptSummary(
                attempt_id=t.id,
                quiz_id=t.quiz_id,
                quiz_title=t.quiz.title,
                quiz_category=t.quiz.category,
                status=t.status,
                started_at=ensure_utc(t.started_at),
                submitted_at=ensure_utc(t.submitted_at) if t.submitted_at else None,
                deadline_at=ensure_utc(t.deadline_at),
                score=t.score,
                rejection_reason=t.rejection_reason,
            )
            for t in tentatives
        ]

    def get_global_leaderboard(
        self,
        category: Category | None = None,
    ) -> list[GlobalLeaderboardEntry]:
        """Compute global or per-category student leaderboard across published quizzes."""
        attempts = self.tentative_repo.list_graded_published(category=category)

        # Keep each student's best score per quiz so re-taking cannot artificially inflate points
        by_student: dict[int, dict[str, object]] = {}
        for attempt in attempts:
            sid = attempt.student_id
            score = Decimal(attempt.score or Decimal("0.00"))
            entry = by_student.setdefault(
                sid,
                {
                    "student_name": attempt.student.full_name,
                    "best_by_quiz": {},
                    "all_scores": [],
                },
            )
            best_by_quiz: dict[int, Decimal] = entry["best_by_quiz"]  # type: ignore[assignment]
            prev = best_by_quiz.get(attempt.quiz_id)
            if prev is None or score > prev:
                best_by_quiz[attempt.quiz_id] = score
            entry["all_scores"].append(score)  # type: ignore[attr-defined]

        rows: list[tuple[Decimal, Decimal, int, str, int, Decimal]] = []
        for sid, info in by_student.items():
            best_by_quiz = info["best_by_quiz"]  # type: ignore[assignment]
            best_scores = list(best_by_quiz.values())
            total_points = sum(best_scores, Decimal("0.00")).quantize(
                TWO_PLACES, rounding=ROUND_HALF_UP
            )
            avg_score = (total_points / Decimal(len(best_scores))).quantize(
                TWO_PLACES, rounding=ROUND_HALF_UP
            )
            best_score = max(best_scores).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)
            rows.append(
                (
                    total_points,
                    avg_score,
                    len(best_scores),
                    str(info["student_name"]),
                    sid,
                    best_score,
                )
            )

        rows.sort(key=lambda r: (-r[0], -r[1], -r[2], r[3].lower()))
        return [
            GlobalLeaderboardEntry(
                rank=rank,
                student_id=sid,
                student_name=name,
                total_points=total_pts,
                average_score=avg_sc,
                best_score=best_sc,
                quizzes_completed=completed,
            )
            for rank, (total_pts, avg_sc, completed, name, sid, best_sc) in enumerate(rows, start=1)
        ]

    def get_leaderboard(self, quiz_id: int, current_user: User) -> list[LeaderboardEntry]:
        quiz = self.quiz_repo.get_by_id(quiz_id)
        if quiz is None:
            raise NotFoundError("Quiz not found.", code="QUIZ_NOT_FOUND")

        if current_user.role == UserRole.ENSEIGNANT:
            if quiz.created_by_id != current_user.id:
                raise ForbiddenError(
                    "You can only view leaderboards for your own quizzes.",
                    code="QUIZ_OWNERSHIP_REQUIRED",
                )
        elif not quiz.is_published:
            raise NotFoundError("Quiz not found.", code="QUIZ_NOT_FOUND")

        ranked_attempts = self.tentative_repo.list_leaderboard(quiz_id)
        return [
            LeaderboardEntry(
                rank=rank,
                attempt_id=t.id,
                student_id=t.student_id,
                student_name=t.student.full_name,
                score=Decimal(t.score or Decimal("0.00")).quantize(
                    TWO_PLACES, rounding=ROUND_HALF_UP
                ),
                submitted_at=ensure_utc(t.submitted_at or t.started_at),
            )
            for rank, t in enumerate(ranked_attempts, start=1)
        ]

    def get_quiz_stats(self, quiz_id: int, teacher: User) -> QuizStatsResponse:
        quiz = self.quiz_service.get_owned_quiz_or_raise(quiz_id, teacher, with_questions=True)
        attempts = self.tentative_repo.list_by_quiz(quiz_id)

        graded = [
            t for t in attempts if t.status == TentativeStatus.CORRIGEE and t.score is not None
        ]
        in_progress = [t for t in attempts if t.status == TentativeStatus.EN_COURS]
        rejected = [t for t in attempts if t.status == TentativeStatus.REJETEE]

        scores = [Decimal(t.score) for t in graded if t.score is not None]
        avg_score = (
            (sum(scores, Decimal("0.00")) / Decimal(len(scores))).quantize(
                TWO_PLACES, rounding=ROUND_HALF_UP
            )
            if scores
            else None
        )
        highest_score = max(scores).quantize(TWO_PLACES, rounding=ROUND_HALF_UP) if scores else None
        lowest_score = min(scores).quantize(TWO_PLACES, rounding=ROUND_HALF_UP) if scores else None

        return QuizStatsResponse(
            quiz_id=quiz.id,
            quiz_title=quiz.title,
            total_attempts=len(attempts),
            graded_attempts=len(graded),
            in_progress_attempts=len(in_progress),
            rejected_attempts=len(rejected),
            average_score=avg_score,
            highest_score=highest_score,
            lowest_score=lowest_score,
            question_count=len(quiz.questions),
        )

    @staticmethod
    def _build_start_response(tentative: Tentative, server_now: datetime) -> StartAttemptResponse:
        quiz = tentative.quiz
        ordered_tqs = sorted(tentative.tentative_questions, key=lambda item: item.order_index)
        student_questions = [
            QuestionStudentResponse(
                **sanitize_question_for_student(
                    question_id=tq.question.id,
                    order_index=tq.order_index,
                    text=tq.question.text,
                    choices=list(tq.question.choices_json),
                    difficulty=tq.question.difficulty,
                    category=tq.question.category,
                    points=Decimal(tq.question.points),
                )
            )
            for tq in ordered_tqs
        ]
        return StartAttemptResponse(
            attempt_id=tentative.id,
            quiz_id=quiz.id,
            quiz_title=quiz.title,
            quiz_description=quiz.description,
            quiz_category=quiz.category,
            status=tentative.status,
            started_at=ensure_utc(tentative.started_at),
            deadline_at=ensure_utc(tentative.deadline_at),
            server_now=ensure_utc(server_now),
            duration_max_seconds=quiz.duration_max_seconds,
            network_margin_seconds=quiz.network_margin_seconds,
            correct_points=Decimal(quiz.correct_points),
            wrong_points=Decimal(quiz.wrong_points),
            questions=student_questions,
        )

    def _build_result_response(self, tentative: Tentative) -> AttemptResultResponse:
        quiz = tentative.quiz
        ordered_tqs = sorted(tentative.tentative_questions, key=lambda item: item.order_index)
        is_graded = tentative.status == TentativeStatus.CORRIGEE

        correct_count = 0
        wrong_count = 0
        unanswered_count = 0
        breakdown: list[QuestionBreakdownItem] = []

        for tq in ordered_tqs:
            if is_graded:
                if tq.selected_index is None:
                    unanswered_count += 1
                    pts = Decimal("0.00")
                elif tq.is_correct:
                    correct_count += 1
                    pts = Decimal(quiz.correct_points).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)
                else:
                    wrong_count += 1
                    pts = Decimal(quiz.wrong_points).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)

                breakdown.append(
                    QuestionBreakdownItem(
                        question_id=tq.question.id,
                        order_index=tq.order_index,
                        text=tq.question.text,
                        choices=list(tq.question.choices_json),
                        difficulty=tq.question.difficulty,
                        selected_index=tq.selected_index,
                        correct_index=tq.question.correct_index,
                        is_correct=tq.is_correct,
                        points_awarded=pts,
                    )
                )
            else:
                # Never reveal answer key for EN_COURS or REJETEE attempts
                breakdown.append(
                    QuestionBreakdownItem(
                        question_id=tq.question.id,
                        order_index=tq.order_index,
                        text=tq.question.text,
                        choices=list(tq.question.choices_json),
                        difficulty=tq.question.difficulty,
                        selected_index=tq.selected_index,
                        correct_index=None,
                        is_correct=None,
                        points_awarded=None,
                    )
                )

        rank: int | None = None
        leaderboard = self.tentative_repo.list_leaderboard(quiz.id)
        if is_graded:
            for idx, entry in enumerate(leaderboard, start=1):
                if entry.id == tentative.id:
                    rank = idx
                    break

        max_possible = (Decimal(quiz.correct_points) * Decimal(len(ordered_tqs))).quantize(
            TWO_PLACES, rounding=ROUND_HALF_UP
        )

        return AttemptResultResponse(
            attempt_id=tentative.id,
            quiz_id=quiz.id,
            quiz_title=quiz.title,
            student_id=tentative.student_id,
            status=tentative.status,
            started_at=ensure_utc(tentative.started_at),
            submitted_at=ensure_utc(tentative.submitted_at) if tentative.submitted_at else None,
            deadline_at=ensure_utc(tentative.deadline_at),
            score=(
                Decimal(tentative.score).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)
                if tentative.score is not None
                else None
            ),
            max_possible_score=max_possible,
            correct_count=correct_count,
            wrong_count=wrong_count,
            unanswered_count=unanswered_count,
            rejection_reason=tentative.rejection_reason,
            rank=rank,
            total_participants=len(leaderboard),
            breakdown=breakdown,
        )
