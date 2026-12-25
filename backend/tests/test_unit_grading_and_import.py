"""Unit tests for pure domain logic (zero database usage)."""

import random
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest
from pydantic import ValidationError

from app.models.enums import Difficulty
from app.schemas.question import QuestionStudentResponse
from app.services.grading_engine import (
    calculate_weighted_score,
    compute_deadline,
    draw_stratified_questions,
    is_submission_on_time,
    sanitize_question_for_student,
    validate_qcm_payload,
)
from app.services.import_parser import parse_dirty_csv, parse_dirty_json


@dataclass
class _StubQuestion:
    id: int
    difficulty: Difficulty


def test_weighted_score_calculation() -> None:
    """Verify exact Decimal weighted scoring: +2.00 correct, -0.50 wrong, 0.00 unanswered."""
    answer_key = {1: 0, 2: 2, 3: 1, 4: 3, 5: 0}
    submitted = {
        1: 0,  # +2.00
        2: 2,  # +2.00
        3: 0,  # -0.50 (wrong)
        4: None,  # 0.00 (explicitly unanswered)
        # 5 omitted -> 0.00 (unanswered)
    }

    outcome = calculate_weighted_score(
        answer_key=answer_key,
        submitted_answers=submitted,
        correct_points=Decimal("2.00"),
        wrong_points=Decimal("-0.50"),
    )

    assert outcome.total_score == Decimal("3.50")
    assert outcome.correct_count == 2
    assert outcome.wrong_count == 1
    assert outcome.unanswered_count == 2
    assert outcome.details[1].is_correct is True
    assert outcome.details[3].is_correct is False
    assert outcome.details[4].is_correct is None
    assert outcome.details[5].points_awarded == Decimal("0.00")


def test_reject_submission_after_deadline() -> None:
    """Verify server-side chrono enforces duration_max_seconds + network_margin_seconds."""
    started = datetime(2026, 4, 1, 10, 0, 0, tzinfo=UTC)
    deadline = compute_deadline(started, duration_max_seconds=60, network_margin_seconds=5)
    assert deadline == started + timedelta(seconds=65)

    # Exact boundary (65s) is accepted
    assert is_submission_on_time(started, started + timedelta(seconds=65), 60, 5) is True
    # Within duration (30s) is accepted
    assert is_submission_on_time(started, started + timedelta(seconds=30), 60, 5) is True
    # 1 second past deadline (66s) is rejected
    assert is_submission_on_time(started, started + timedelta(seconds=66), 60, 5) is False


def test_random_draw_stratified_by_difficulty() -> None:
    """Verify stratified draw selects exact difficulty quotas without replacement."""
    pool = (
        [_StubQuestion(id=i, difficulty=Difficulty.FACILE) for i in range(1, 6)]
        + [_StubQuestion(id=i, difficulty=Difficulty.MOYEN) for i in range(6, 11)]
        + [_StubQuestion(id=i, difficulty=Difficulty.DIFFICILE) for i in range(11, 14)]
    )

    drawn = draw_stratified_questions(
        pool,
        facile_count=2,
        moyen_count=3,
        difficile_count=1,
        rng=random.Random(42),
    )

    assert len(drawn) == 6
    assert len({q.id for q in drawn}) == 6
    assert sum(1 for q in drawn if q.difficulty == Difficulty.FACILE) == 2
    assert sum(1 for q in drawn if q.difficulty == Difficulty.MOYEN) == 3
    assert sum(1 for q in drawn if q.difficulty == Difficulty.DIFFICILE) == 1

    # Exceeding available count must fail cleanly
    with pytest.raises(ValueError, match="Insufficient questions"):
        draw_stratified_questions(pool, facile_count=2, moyen_count=2, difficile_count=5)


def test_dirty_csv_import_parsing_and_report() -> None:
    """Verify line-by-line dirty CSV cleaning accepts valid rows and reports exact rejections."""
    dirty_csv = "\n".join(
        [
            "text,choice_a,choice_b,choice_c,choice_d,correct_index,difficulty,points",
            "  Quelle est la capitale ? , Alger , Oran , Annaba , Setif , 0 , facile , 2.5 ",
            "Question avec choix dupliques,Oui,oui,Non,Peut-etre,0,MOYEN,2",
            "Question index hors bornes,A,B,C,D,5,DIFFICILE,2",
            ",A,B,C,D,1,FACILE,2",
            "Points negatifs,A,B,C,D,1,moyen,-3",
            "Difficulte inconnue,A,B,C,D,2,impossible,2",
            "Choix manquant,A,B,,D,0,difficile,2",
            "Deuxieme bonne question,Py,JS,Go,Rust,3,DiFfIcIlE,",
        ]
    )

    batch = parse_dirty_csv(dirty_csv)

    assert batch.total_rows == 8
    assert len(batch.accepted) == 2
    assert len(batch.rejected) == 6

    assert batch.accepted[0].text == "Quelle est la capitale ?"
    assert batch.accepted[0].difficulty == Difficulty.FACILE
    assert batch.accepted[0].points == Decimal("2.50")
    assert batch.accepted[1].difficulty == Difficulty.DIFFICILE
    assert batch.accepted[1].points == Decimal("2.00")

    rejected_by_line = {r.line_number: r.error_reason for r in batch.rejected}
    assert "Duplicate" in rejected_by_line[3]
    assert "out of bounds" in rejected_by_line[4]
    assert "empty" in rejected_by_line[5].lower()
    assert "positive" in rejected_by_line[6].lower()
    assert "Invalid difficulty" in rejected_by_line[7]
    assert "non-empty" in rejected_by_line[8].lower()


def test_qcm_validation_and_answer_key_never_exposed() -> None:
    """Verify strict 4-choice QCM rules and guarantee student DTO cannot carry correct_index."""
    cleaned_text, cleaned_choices, idx = validate_qcm_payload(
        "  2 + 2 = ? ",
        [" 3 ", " 4 ", " 5 ", " 6 "],
        1,
    )
    assert cleaned_text == "2 + 2 = ?"
    assert cleaned_choices == ["3", "4", "5", "6"]
    assert idx == 1

    with pytest.raises(ValueError, match="Duplicate"):
        validate_qcm_payload("Dup?", ["A", "a", "B", "C"], 0)

    with pytest.raises(ValueError, match="between 0 and 3"):
        validate_qcm_payload("Bounds?", ["A", "B", "C", "D"], 4)

    sanitized = sanitize_question_for_student(
        question_id=99,
        order_index=0,
        text=cleaned_text,
        choices=cleaned_choices,
        difficulty=Difficulty.FACILE,
        points=Decimal("2.00"),
    )
    assert "correct_index" not in sanitized
    assert "is_correct" not in sanitized

    dto = QuestionStudentResponse(**sanitized)
    dumped = dto.model_dump()
    assert "correct_index" not in dumped
    assert "is_correct" not in dumped

    # Passing forbidden answer key fields to QuestionStudentResponse must raise ValidationError
    with pytest.raises(ValidationError):
        QuestionStudentResponse(**sanitized, correct_index=1)  # type: ignore[call-arg]


def test_dirty_json_import_parsing_and_malformed_recovery() -> None:
    """Verify dirty JSON parsing handles mixed valid/invalid objects and malformed JSON safely."""
    dirty_json = (
        '[{"text": "Valid Q", "choices": ["A", "B", "C", "D"], "correct_index": 2, '
        '"difficulty": "moyen"}, '
        '{"text": "Bad choices", "choices": ["OnlyOne"], "correct_index": 0, '
        '"difficulty": "facile"}, '
        '"not-an-object"]'
    )
    batch = parse_dirty_json(dirty_json)
    assert batch.total_rows == 3
    assert len(batch.accepted) == 1
    assert len(batch.rejected) == 2

    broken = parse_dirty_json("{broken json!!!")
    assert broken.total_rows == 1
    assert len(broken.accepted) == 0
    assert len(broken.rejected) == 1
    assert "Malformed JSON" in broken.rejected[0].error_reason
