"""Attempt (Tentative), submission, leaderboard, and quiz statistics schemas."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import Category, Difficulty, TentativeStatus
from app.schemas.question import QuestionStudentResponse


class StartAttemptResponse(BaseModel):
    """Returned when starting or resuming a quiz attempt (zero answer keys)."""

    model_config = ConfigDict(extra="forbid")

    attempt_id: int
    quiz_id: int
    quiz_title: str
    quiz_description: str
    quiz_category: Category = Category.INFORMATIQUE
    status: TentativeStatus
    started_at: datetime
    deadline_at: datetime
    server_now: datetime
    duration_max_seconds: int
    network_margin_seconds: int
    correct_points: Decimal
    wrong_points: Decimal
    questions: list[QuestionStudentResponse]


class AnswerSubmissionItem(BaseModel):
    question_id: int
    selected_index: int | None = Field(default=None, ge=0, le=3)


class SubmitAttemptRequest(BaseModel):
    answers: list[AnswerSubmissionItem] = Field(default_factory=list)


class QuestionBreakdownItem(BaseModel):
    question_id: int
    order_index: int
    text: str
    choices: list[str]
    difficulty: Difficulty
    selected_index: int | None
    correct_index: int | None = None
    is_correct: bool | None = None
    points_awarded: Decimal | None = None


class AttemptResultResponse(BaseModel):
    attempt_id: int
    quiz_id: int
    quiz_title: str
    student_id: int
    status: TentativeStatus
    started_at: datetime
    submitted_at: datetime | None
    deadline_at: datetime
    score: Decimal | None
    max_possible_score: Decimal
    correct_count: int
    wrong_count: int
    unanswered_count: int
    rejection_reason: str | None = None
    rank: int | None = None
    total_participants: int = 0
    breakdown: list[QuestionBreakdownItem] = Field(default_factory=list)


class StudentAttemptSummary(BaseModel):
    attempt_id: int
    quiz_id: int
    quiz_title: str
    quiz_category: Category = Category.INFORMATIQUE
    status: TentativeStatus
    started_at: datetime
    submitted_at: datetime | None
    deadline_at: datetime
    score: Decimal | None
    rejection_reason: str | None = None


class LeaderboardEntry(BaseModel):
    rank: int
    attempt_id: int
    student_id: int
    student_name: str
    score: Decimal
    submitted_at: datetime


class GlobalLeaderboardEntry(BaseModel):
    rank: int
    student_id: int
    student_name: str
    total_points: Decimal
    average_score: Decimal
    best_score: Decimal
    quizzes_completed: int


class QuizStatsResponse(BaseModel):
    quiz_id: int
    quiz_title: str
    total_attempts: int
    graded_attempts: int
    in_progress_attempts: int
    rejected_attempts: int
    average_score: Decimal | None
    highest_score: Decimal | None
    lowest_score: Decimal | None
    question_count: int
