"""Pure domain logic for anti-cheat chrono, weighted grading, stratified draw, and QCM validation.

This module has zero database dependencies so it can be unit-tested in complete isolation.
"""

import random
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from decimal import ROUND_HALF_UP, Decimal
from typing import Protocol, TypeVar

from app.models.enums import Category, Difficulty

TWO_PLACES = Decimal("0.01")


class HasDifficulty(Protocol):
    difficulty: Difficulty


TQuestion = TypeVar("TQuestion", bound=HasDifficulty)


@dataclass(frozen=True)
class GradedQuestionResult:
    question_id: int
    selected_index: int | None
    correct_index: int
    is_correct: bool | None
    points_awarded: Decimal


@dataclass(frozen=True)
class GradingOutcome:
    total_score: Decimal
    correct_count: int
    wrong_count: int
    unanswered_count: int
    details: dict[int, GradedQuestionResult]


def ensure_utc(dt: datetime) -> datetime:
    """Normalize a datetime to timezone-aware UTC (handles SQLite naive datetimes)."""
    if dt.tzinfo is None:
        return dt.replace(tzinfo=UTC)
    return dt.astimezone(UTC)


def compute_deadline(
    started_at: datetime,
    duration_max_seconds: int,
    network_margin_seconds: int = 5,
) -> datetime:
    """Compute authoritative server-side deadline = started_at + duration + margin."""
    start_utc = ensure_utc(started_at)
    return start_utc + timedelta(seconds=duration_max_seconds + network_margin_seconds)


def is_submission_on_time(
    started_at: datetime,
    submitted_at: datetime,
    duration_max_seconds: int,
    network_margin_seconds: int = 5,
) -> bool:
    """Return True if server submission time does not exceed computed deadline."""
    deadline = compute_deadline(started_at, duration_max_seconds, network_margin_seconds)
    return ensure_utc(submitted_at) <= deadline


def validate_qcm_payload(
    text: str,
    choices: Sequence[str],
    correct_index: int,
) -> tuple[str, list[str], int]:
    """Validate and clean a 4-choice QCM question payload."""
    cleaned_text = text.strip() if isinstance(text, str) else ""
    if not cleaned_text:
        raise ValueError("Question text cannot be empty.")

    if not isinstance(choices, Sequence) or isinstance(choices, str | bytes):
        raise ValueError("Choices must be a list of 4 strings.")

    cleaned_choices = [c.strip() if isinstance(c, str) else "" for c in choices]
    if len(cleaned_choices) != 4:
        raise ValueError(f"Expected exactly 4 choices, got {len(cleaned_choices)}.")

    if any(not choice for choice in cleaned_choices):
        raise ValueError("All 4 choices must be non-empty.")

    normalized_unique = {choice.casefold() for choice in cleaned_choices}
    if len(normalized_unique) != 4:
        raise ValueError("Duplicate choices detected.")

    if isinstance(correct_index, bool) or not isinstance(correct_index, int):
        raise ValueError("correct_index must be an integer between 0 and 3.")

    if correct_index < 0 or correct_index > 3:
        raise ValueError("correct_index must be between 0 and 3.")

    return cleaned_text, cleaned_choices, correct_index


def sanitize_question_for_student(
    *,
    question_id: int,
    order_index: int,
    text: str,
    choices: list[str],
    difficulty: Difficulty,
    points: Decimal,
    category: Category = Category.INFORMATIQUE,
) -> dict[str, object]:
    """Return a student-safe question dictionary strictly excluding any answer key."""
    return {
        "id": question_id,
        "order_index": order_index,
        "text": text,
        "choices": list(choices),
        "difficulty": difficulty,
        "category": category,
        "points": points,
    }


def calculate_weighted_score(
    answer_key: dict[int, int],
    submitted_answers: dict[int, int | None],
    correct_points: Decimal = Decimal("2.00"),
    wrong_points: Decimal = Decimal("-0.50"),
) -> GradingOutcome:
    """Compute weighted score (+correct_points, wrong_points, 0 unanswered) as exact Decimal."""
    total = Decimal("0.00")
    correct_count = 0
    wrong_count = 0
    unanswered_count = 0
    details: dict[int, GradedQuestionResult] = {}

    for question_id, correct_index in answer_key.items():
        selected = submitted_answers.get(question_id)
        if selected is None:
            unanswered_count += 1
            awarded = Decimal("0.00")
            is_correct: bool | None = None
        elif selected == correct_index:
            correct_count += 1
            awarded = Decimal(correct_points)
            is_correct = True
        else:
            wrong_count += 1
            awarded = Decimal(wrong_points)
            is_correct = False

        total += awarded
        details[question_id] = GradedQuestionResult(
            question_id=question_id,
            selected_index=selected,
            correct_index=correct_index,
            is_correct=is_correct,
            points_awarded=awarded.quantize(TWO_PLACES, rounding=ROUND_HALF_UP),
        )

    return GradingOutcome(
        total_score=total.quantize(TWO_PLACES, rounding=ROUND_HALF_UP),
        correct_count=correct_count,
        wrong_count=wrong_count,
        unanswered_count=unanswered_count,
        details=details,
    )


def draw_stratified_questions(
    questions: Sequence[TQuestion],
    facile_count: int,
    moyen_count: int,
    difficile_count: int,
    rng: random.Random | None = None,
) -> list[TQuestion]:
    """Randomly draw questions stratified by difficulty quotas without replacement."""
    quotas: dict[Difficulty, int] = {
        Difficulty.FACILE: facile_count,
        Difficulty.MOYEN: moyen_count,
        Difficulty.DIFFICILE: difficile_count,
    }
    if any(count < 0 for count in quotas.values()):
        raise ValueError("Difficulty quotas cannot be negative.")
    if sum(quotas.values()) <= 0:
        raise ValueError("Total question quota must be greater than zero.")

    buckets: dict[Difficulty, list[TQuestion]] = {
        Difficulty.FACILE: [],
        Difficulty.MOYEN: [],
        Difficulty.DIFFICILE: [],
    }
    for question in questions:
        buckets[question.difficulty].append(question)

    missing: list[str] = []
    for diff, required in quotas.items():
        available = len(buckets[diff])
        if available < required:
            missing.append(f"{diff.value} (required {required}, available {available})")
    if missing:
        raise ValueError(f"Insufficient questions for stratified draw: {', '.join(missing)}.")

    generator = rng or random.SystemRandom()
    selected: list[TQuestion] = []
    for diff, required in quotas.items():
        if required > 0:
            selected.extend(generator.sample(buckets[diff], required))

    generator.shuffle(selected)
    return selected
