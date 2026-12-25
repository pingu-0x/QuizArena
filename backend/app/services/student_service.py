"""Student profile statistics, per-category progress, score trend, and achievements service."""

from decimal import ROUND_HALF_UP, Decimal

from sqlalchemy.orm import Session

from app.models.enums import Category, TentativeStatus
from app.models.user import User
from app.repositories.tentative_repository import TentativeRepository
from app.schemas.attempt import StudentAttemptSummary
from app.schemas.student import (
    AchievementBadge,
    CategoryProgressItem,
    ScoreTrendPoint,
    StudentStatsResponse,
)
from app.services.grading_engine import TWO_PLACES, ensure_utc


class StudentService:
    """Computes private progress analytics strictly for the authenticated student."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.tentative_repo = TentativeRepository(db)

    def get_my_stats(self, student: User) -> StudentStatsResponse:
        attempts = self.tentative_repo.list_by_student_with_details(student.id)

        graded = [
            t for t in attempts if t.status == TentativeStatus.CORRIGEE and t.score is not None
        ]
        in_progress = [t for t in attempts if t.status == TentativeStatus.EN_COURS]
        rejected = [t for t in attempts if t.status == TentativeStatus.REJETEE]

        distinct_quiz_ids = {t.quiz_id for t in attempts}
        scores = [Decimal(t.score) for t in graded if t.score is not None]

        total_points = sum(scores, Decimal("0.00")).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)
        avg_score = (
            (total_points / Decimal(len(scores))).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)
            if scores
            else None
        )
        best_score = max(scores).quantize(TWO_PLACES, rounding=ROUND_HALF_UP) if scores else None

        passed_count = 0
        perfect_count = 0
        score_trend: list[ScoreTrendPoint] = []
        cat_buckets: dict[Category, dict[str, object]] = {}

        for attempt in attempts:
            cat = attempt.quiz.category
            bucket = cat_buckets.setdefault(
                cat,
                {
                    "attempts_count": 0,
                    "graded_scores": [],
                    "percentages": [],
                    "passed": 0,
                },
            )
            bucket["attempts_count"] = int(bucket["attempts_count"]) + 1

            if attempt.status == TentativeStatus.CORRIGEE and attempt.score is not None:
                score_dec = Decimal(attempt.score).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)
                q_count = max(
                    len(attempt.tentative_questions),
                    attempt.quiz.facile_count
                    + attempt.quiz.moyen_count
                    + attempt.quiz.difficile_count,
                    1,
                )
                max_score = (Decimal(attempt.quiz.correct_points) * Decimal(q_count)).quantize(
                    TWO_PLACES, rounding=ROUND_HALF_UP
                )
                pct = (
                    max(0.0, min(100.0, float((score_dec / max_score) * Decimal("100"))))
                    if max_score > 0
                    else 0.0
                )
                pct_rounded = round(pct, 1)

                if pct >= 50.0:
                    passed_count += 1
                    bucket["passed"] = int(bucket["passed"]) + 1
                if max_score > 0 and score_dec >= max_score:
                    perfect_count += 1

                bucket["graded_scores"].append(score_dec)  # type: ignore[attr-defined]
                bucket["percentages"].append(pct_rounded)  # type: ignore[attr-defined]

                score_trend.append(
                    ScoreTrendPoint(
                        attempt_id=attempt.id,
                        quiz_id=attempt.quiz_id,
                        quiz_title=attempt.quiz.title,
                        category=cat,
                        score=score_dec,
                        max_score=max_score,
                        percentage=pct_rounded,
                        submitted_at=ensure_utc(attempt.submitted_at or attempt.started_at),
                    )
                )

        # Chronological order for line chart
        score_trend.sort(key=lambda pt: pt.submitted_at)

        overall_success_rate = round((passed_count / len(graded)) * 100.0, 1) if graded else 0.0

        category_progress: list[CategoryProgressItem] = []
        for cat, bucket in cat_buckets.items():
            g_scores: list[Decimal] = bucket["graded_scores"]  # type: ignore[assignment]
            pcts: list[float] = bucket["percentages"]  # type: ignore[assignment]
            g_count = len(g_scores)
            cat_avg = (
                (sum(g_scores, Decimal("0.00")) / Decimal(g_count)).quantize(
                    TWO_PLACES, rounding=ROUND_HALF_UP
                )
                if g_count
                else None
            )
            cat_best = (
                max(g_scores).quantize(TWO_PLACES, rounding=ROUND_HALF_UP) if g_count else None
            )
            cat_success = round((int(bucket["passed"]) / g_count) * 100.0, 1) if g_count else 0.0
            mastery = round(sum(pcts) / g_count, 1) if g_count else 0.0

            category_progress.append(
                CategoryProgressItem(
                    category=cat,
                    attempts_count=int(bucket["attempts_count"]),
                    graded_count=g_count,
                    average_score=cat_avg,
                    best_score=cat_best,
                    success_rate=cat_success,
                    mastery_percent=mastery,
                )
            )

        category_progress.sort(key=lambda item: (-item.mastery_percent, -item.attempts_count))

        recent_attempts = [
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
            for t in attempts[:15]
        ]

        achievements = [
            AchievementBadge(code="FIRST_QUIZ", unlocked=len(graded) >= 1),
            AchievementBadge(code="FIVE_QUIZZES", unlocked=len(graded) >= 5),
            AchievementBadge(code="PERFECT_SCORE", unlocked=perfect_count >= 1),
            AchievementBadge(code="MULTI_CATEGORY", unlocked=len(cat_buckets) >= 3),
            AchievementBadge(
                code="HIGH_ACCURACY",
                unlocked=len(graded) >= 2 and overall_success_rate >= 80.0,
            ),
        ]

        return StudentStatsResponse(
            user_id=student.id,
            full_name=student.full_name,
            email=student.email,
            avatar_url=student.avatar_url,
            bio=student.bio,
            total_quizzes_taken=len(distinct_quiz_ids),
            total_attempts=len(attempts),
            graded_attempts=len(graded),
            in_progress_attempts=len(in_progress),
            rejected_attempts=len(rejected),
            average_score=avg_score,
            best_score=best_score,
            total_points=total_points,
            success_rate=overall_success_rate,
            category_progress=category_progress,
            score_trend=score_trend,
            recent_attempts=recent_attempts,
            achievements=achievements,
        )
