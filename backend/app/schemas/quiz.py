"""Quiz request and response schemas."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models.enums import Category


class CategoryInfoResponse(BaseModel):
    value: Category
    label_fr: str
    label_en: str
    label_ar: str


class QuizCreateRequest(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(default="", max_length=2000)
    category: Category = Category.INFORMATIQUE
    duration_max_seconds: int = Field(default=300, ge=10, le=14400)
    network_margin_seconds: int = Field(default=5, ge=0, le=60)
    correct_points: Decimal = Field(default=Decimal("2.00"), gt=Decimal("0"))
    wrong_points: Decimal = Field(default=Decimal("-0.50"), le=Decimal("0"))
    facile_count: int = Field(default=2, ge=0, le=200)
    moyen_count: int = Field(default=2, ge=0, le=200)
    difficile_count: int = Field(default=1, ge=0, le=200)
    is_published: bool = False

    @model_validator(mode="after")
    def validate_total_questions(self) -> "QuizCreateRequest":
        if (self.facile_count + self.moyen_count + self.difficile_count) <= 0:
            raise ValueError(
                "At least one difficulty quota (facile, moyen, or difficile) must be > 0."
            )
        return self


class QuizUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    category: Category | None = None
    duration_max_seconds: int | None = Field(default=None, ge=10, le=14400)
    network_margin_seconds: int | None = Field(default=None, ge=0, le=60)
    correct_points: Decimal | None = Field(default=None, gt=Decimal("0"))
    wrong_points: Decimal | None = Field(default=None, le=Decimal("0"))
    facile_count: int | None = Field(default=None, ge=0, le=200)
    moyen_count: int | None = Field(default=None, ge=0, le=200)
    difficile_count: int | None = Field(default=None, ge=0, le=200)
    is_published: bool | None = None


class QuestionPoolCounts(BaseModel):
    FACILE: int = 0
    MOYEN: int = 0
    DIFFICILE: int = 0
    total: int = 0


class QuizResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str
    category: Category
    duration_max_seconds: int
    network_margin_seconds: int
    correct_points: Decimal
    wrong_points: Decimal
    facile_count: int
    moyen_count: int
    difficile_count: int
    created_by_id: int
    is_published: bool
    created_at: datetime
    available_questions: QuestionPoolCounts = Field(default_factory=QuestionPoolCounts)
    can_start: bool = False
