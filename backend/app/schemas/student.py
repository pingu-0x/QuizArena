"""Student profile statistics, category progress, score trend, and achievement schemas."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field

from app.models.enums import Category
from app.schemas.attempt import StudentAttemptSummary


class CategoryProgressItem(BaseModel):
    category: Category
    attempts_count: int
    graded_count: int
    average_score: Decimal | None
    best_score: Decimal | None
    success_rate: float
    mastery_percent: float


class ScoreTrendPoint(BaseModel):
    attempt_id: int
    quiz_id: int
    quiz_title: str
    category: Category
    score: Decimal
    max_score: Decimal
    percentage: float
    submitted_at: datetime


class AchievementBadge(BaseModel):
    code: str
    unlocked: bool


class StudentStatsResponse(BaseModel):
    user_id: int
    full_name: str
    email: str
    avatar_url: str | None = None
    bio: str | None = None
    total_quizzes_taken: int
    total_attempts: int
    graded_attempts: int
    in_progress_attempts: int
    rejected_attempts: int
    average_score: Decimal | None
    best_score: Decimal | None
    total_points: Decimal
    success_rate: float
    category_progress: list[CategoryProgressItem] = Field(default_factory=list)
    score_trend: list[ScoreTrendPoint] = Field(default_factory=list)
    recent_attempts: list[StudentAttemptSummary] = Field(default_factory=list)
    achievements: list[AchievementBadge] = Field(default_factory=list)
