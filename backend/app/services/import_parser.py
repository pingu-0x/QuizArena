"""Pure dirty CSV and JSON question parser with line-by-line validation and reporting."""

import csv
import io
import json
from dataclasses import dataclass, field
from decimal import Decimal, InvalidOperation
from typing import Any

from app.models.enums import Category, Difficulty
from app.services.grading_engine import validate_qcm_payload

DEFAULT_POINTS = Decimal("2.00")


@dataclass(frozen=True)
class ParsedQuestionData:
    text: str
    choices: list[str]
    correct_index: int
    difficulty: Difficulty
    points: Decimal
    category: Category | None = None


@dataclass(frozen=True)
class RejectedImportRow:
    line_number: int
    raw_content: str
    error_reason: str


@dataclass
class ParsedImportBatch:
    total_rows: int = 0
    accepted: list[ParsedQuestionData] = field(default_factory=list)
    rejected: list[RejectedImportRow] = field(default_factory=list)


def _normalize_difficulty(raw_value: Any) -> Difficulty:
    if not isinstance(raw_value, str) or not raw_value.strip():
        raise ValueError("Missing difficulty (expected FACILE, MOYEN, or DIFFICILE).")
    normalized = raw_value.strip().upper()
    try:
        return Difficulty(normalized)
    except ValueError as exc:
        raise ValueError(
            f"Invalid difficulty '{raw_value.strip()}' (expected FACILE, MOYEN, or DIFFICILE)."
        ) from exc


def _normalize_optional_category(raw_value: Any) -> Category | None:
    if raw_value is None:
        return None
    if isinstance(raw_value, str) and not raw_value.strip():
        return None
    if not isinstance(raw_value, str):
        raise ValueError("Invalid category value (expected a valid category string).")
    normalized = raw_value.strip().upper().replace(" ", "_")
    try:
        return Category(normalized)
    except ValueError as exc:
        raise ValueError(f"Invalid category '{raw_value.strip()}'.") from exc


def _parse_correct_index(raw_value: Any) -> int:
    if isinstance(raw_value, bool) or raw_value is None:
        raise ValueError("Missing or invalid correct_index (expected integer 0..3).")
    if isinstance(raw_value, int):
        idx = raw_value
    elif isinstance(raw_value, str):
        cleaned = raw_value.strip()
        if not cleaned:
            raise ValueError("Missing correct_index (expected integer 0..3).")
        try:
            idx = int(cleaned)
        except ValueError as exc:
            raise ValueError(f"Invalid correct_index '{cleaned}' (must be integer 0..3).") from exc
    else:
        raise ValueError("Invalid correct_index type (must be integer 0..3).")

    if idx < 0 or idx > 3:
        raise ValueError(f"correct_index '{idx}' out of bounds (must be between 0 and 3).")
    return idx


def _parse_points(raw_value: Any) -> Decimal:
    if raw_value is None:
        return DEFAULT_POINTS
    if isinstance(raw_value, str) and not raw_value.strip():
        return DEFAULT_POINTS
    try:
        points = Decimal(str(raw_value).strip())
    except InvalidOperation as exc:
        raise ValueError(f"Invalid points value '{raw_value}'.") from exc
    if points <= Decimal("0"):
        raise ValueError(f"Points must be strictly positive, got '{points}'.")
    return points.quantize(Decimal("0.01"))


def _extract_choices_from_mapping(row: dict[str, Any]) -> list[str]:
    lowered = {str(k).strip().lower(): v for k, v in row.items() if k is not None}

    if "choices" in lowered and lowered["choices"] is not None:
        raw_choices = lowered["choices"]
        if isinstance(raw_choices, list):
            return [str(c) if c is not None else "" for c in raw_choices]
        if isinstance(raw_choices, str):
            stripped = raw_choices.strip()
            if stripped.startswith("["):
                try:
                    parsed = json.loads(stripped)
                    if isinstance(parsed, list):
                        return [str(c) if c is not None else "" for c in parsed]
                except json.JSONDecodeError as exc:
                    raise ValueError("Malformed JSON array in 'choices' column.") from exc
            delimiter = "|" if "|" in stripped else ";"
            if not stripped:
                return []
            return [part for part in stripped.split(delimiter)]

    key_groups = [
        ("choice_a", "choice_b", "choice_c", "choice_d"),
        ("choice_1", "choice_2", "choice_3", "choice_4"),
        ("option_a", "option_b", "option_c", "option_d"),
        ("choice0", "choice1", "choice2", "choice3"),
    ]
    for group in key_groups:
        if any(k in lowered for k in group):
            return [
                str(lowered.get(k, "") or "")
                for k in group
                if k in lowered and lowered.get(k) is not None
            ]

    return []


def _validate_record(row: dict[str, Any]) -> ParsedQuestionData:
    lowered = {str(k).strip().lower(): v for k, v in row.items() if k is not None}
    raw_text = lowered.get("text")
    if raw_text is None:
        raw_text = lowered.get("question", "")
    text = str(raw_text) if raw_text is not None else ""

    choices = _extract_choices_from_mapping(row)
    correct_index = _parse_correct_index(lowered.get("correct_index"))
    cleaned_text, cleaned_choices, validated_idx = validate_qcm_payload(
        text=text,
        choices=choices,
        correct_index=correct_index,
    )
    difficulty = _normalize_difficulty(lowered.get("difficulty"))
    points = _parse_points(lowered.get("points"))
    category = _normalize_optional_category(lowered.get("category"))

    return ParsedQuestionData(
        text=cleaned_text,
        choices=cleaned_choices,
        correct_index=validated_idx,
        difficulty=difficulty,
        points=points,
        category=category,
    )


def parse_dirty_csv(content: str) -> ParsedImportBatch:
    """Parse a potentially dirty CSV string row by row without crashing."""
    batch = ParsedImportBatch()
    cleaned_content = content.lstrip("\ufeff")
    if not cleaned_content.strip():
        return batch

    reader = csv.reader(io.StringIO(cleaned_content))
    try:
        raw_headers = next(reader)
    except StopIteration:
        return batch

    headers = [h.strip().lower() for h in raw_headers]
    if not any(headers):
        batch.total_rows = 1
        batch.rejected.append(
            RejectedImportRow(
                line_number=1,
                raw_content=",".join(raw_headers),
                error_reason="CSV header row is empty.",
            )
        )
        return batch

    for line_number, values in enumerate(reader, start=2):
        # Skip completely blank lines safely
        if not values or all(not cell.strip() for cell in values):
            continue

        batch.total_rows += 1
        raw_line = ",".join(values)

        if len(values) > len(headers):
            batch.rejected.append(
                RejectedImportRow(
                    line_number=line_number,
                    raw_content=raw_line,
                    error_reason=(
                        f"Too many columns ({len(values)} values for {len(headers)} headers)."
                    ),
                )
            )
            continue

        row_dict: dict[str, Any] = {}
        for idx, header in enumerate(headers):
            row_dict[header] = values[idx] if idx < len(values) else ""

        try:
            parsed = _validate_record(row_dict)
            batch.accepted.append(parsed)
        except ValueError as exc:
            batch.rejected.append(
                RejectedImportRow(
                    line_number=line_number,
                    raw_content=raw_line,
                    error_reason=str(exc),
                )
            )

    return batch


def parse_dirty_json(content: str) -> ParsedImportBatch:
    """Parse a JSON array or newline-delimited JSON objects with per-item validation."""
    batch = ParsedImportBatch()
    cleaned = content.lstrip("\ufeff").strip()
    if not cleaned:
        return batch

    try:
        parsed_root = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        # Fallback: try newline-delimited JSON objects so partially valid files still report cleanly
        lines = [line for line in cleaned.splitlines() if line.strip()]
        if len(lines) > 1 and all(line.strip().startswith("{") for line in lines):
            for line_num, raw_line in enumerate(lines, start=1):
                batch.total_rows += 1
                try:
                    item = json.loads(raw_line)
                    if not isinstance(item, dict):
                        raise ValueError("JSON entry must be an object.")
                    batch.accepted.append(_validate_record(item))
                except (json.JSONDecodeError, ValueError) as item_exc:
                    batch.rejected.append(
                        RejectedImportRow(
                            line_number=line_num,
                            raw_content=raw_line[:300],
                            error_reason=f"Malformed JSON object: {item_exc}",
                        )
                    )
            return batch

        batch.total_rows = 1
        batch.rejected.append(
            RejectedImportRow(
                line_number=exc.lineno or 1,
                raw_content=cleaned[:300],
                error_reason=f"Malformed JSON payload: {exc.msg}",
            )
        )
        return batch

    if isinstance(parsed_root, dict) and isinstance(parsed_root.get("questions"), list):
        items = parsed_root["questions"]
    elif isinstance(parsed_root, list):
        items = parsed_root
    else:
        batch.total_rows = 1
        batch.rejected.append(
            RejectedImportRow(
                line_number=1,
                raw_content=cleaned[:300],
                error_reason="JSON root must be an array of question objects.",
            )
        )
        return batch

    for index, item in enumerate(items, start=1):
        batch.total_rows += 1
        raw_repr = json.dumps(item, ensure_ascii=False)[:300]
        if not isinstance(item, dict):
            batch.rejected.append(
                RejectedImportRow(
                    line_number=index,
                    raw_content=raw_repr,
                    error_reason="Each JSON item must be an object.",
                )
            )
            continue

        try:
            batch.accepted.append(_validate_record(item))
        except ValueError as exc:
            batch.rejected.append(
                RejectedImportRow(
                    line_number=index,
                    raw_content=raw_repr,
                    error_reason=str(exc),
                )
            )

    return batch
