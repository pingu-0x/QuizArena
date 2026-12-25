"""Question schemas separating teacher view (with answer key) from student view (no answer key)."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import Category, Difficulty, QuestionSource
from app.services.grading_engine import validate_qcm_payload


class QuestionCreateRequest(BaseModel):
    text: str = Field(min_length=3, max_length=2000)
    choices: list[str] = Field(min_length=4, max_length=4)
    correct_index: int = Field(ge=0, le=3)
    difficulty: Difficulty
    category: Category | None = None
    points: Decimal = Field(default=Decimal("2.00"), gt=Decimal("0"))

    @field_validator("text")
    @classmethod
    def strip_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Question text cannot be empty.")
        return cleaned

    @field_validator("choices")
    @classmethod
    def validate_choices(cls, value: list[str]) -> list[str]:
        cleaned = [c.strip() for c in value]
        validate_qcm_payload(text="placeholder", choices=cleaned, correct_index=0)
        return cleaned


class QuestionTeacherResponse(BaseModel):
    """Teacher-only representation exposing correct_index."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    quiz_id: int
    text: str
    choices: list[str]
    correct_index: int
    difficulty: Difficulty
    category: Category
    points: Decimal
    source: QuestionSource
    created_at: datetime


class QuestionBankItemResponse(QuestionTeacherResponse):
    """Teacher Question Bank item with parent quiz metadata."""

    quiz_title: str


class BulkDeleteQuestionsRequest(BaseModel):
    question_ids: list[int] = Field(min_length=1, max_length=200)


class BulkDeleteQuestionsResponse(BaseModel):
    deleted_count: int


class QuestionStudentResponse(BaseModel):
    """Student-facing representation. NEVER includes correct_index or answer key."""

    model_config = ConfigDict(extra="forbid")

    id: int
    order_index: int
    text: str
    choices: list[str]
    difficulty: Difficulty
    category: Category = Category.INFORMATIQUE
    points: Decimal
