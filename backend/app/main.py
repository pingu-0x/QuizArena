"""FastAPI application factory and entrypoint for QuizArena."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.exceptions import register_exception_handlers
from app.routers import attempts, auth, questions, quizzes, students


def create_app() -> FastAPI:
    """Instantiate and configure the FastAPI application."""
    settings = get_settings()

    application = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description=(
            "Timed Online Quiz Platform with Server-Side Anti-Cheat Grading, "
            "Stratified Question Draw, Dirty CSV/JSON Bulk Import, and Leaderboards."
        ),
        docs_url="/docs",
        openapi_url="/openapi.json",
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

    register_exception_handlers(application)

    @application.get("/health", tags=["Health"])
    def health_check() -> dict[str, str]:
        return {"status": "ok"}

    application.include_router(auth.router)
    application.include_router(quizzes.router)
    application.include_router(questions.router)
    application.include_router(attempts.router)
    application.include_router(students.router)

    return application


app = create_app()
