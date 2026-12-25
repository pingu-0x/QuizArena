"""Domain exceptions and global FastAPI error handlers."""

import logging

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

logger = logging.getLogger(__name__)


class AppError(Exception):
    """Base application error translated into consistent JSON error envelopes."""

    def __init__(self, detail: str, status_code: int, code: str) -> None:
        super().__init__(detail)
        self.detail = detail
        self.status_code = status_code
        self.code = code


class BadRequestError(AppError):
    def __init__(self, detail: str, code: str = "BAD_REQUEST") -> None:
        super().__init__(detail=detail, status_code=status.HTTP_400_BAD_REQUEST, code=code)


class UnauthorizedError(AppError):
    def __init__(
        self, detail: str = "Authentication required.", code: str = "UNAUTHORIZED"
    ) -> None:
        super().__init__(detail=detail, status_code=status.HTTP_401_UNAUTHORIZED, code=code)


class ForbiddenError(AppError):
    def __init__(self, detail: str = "Insufficient permissions.", code: str = "FORBIDDEN") -> None:
        super().__init__(detail=detail, status_code=status.HTTP_403_FORBIDDEN, code=code)


class NotFoundError(AppError):
    def __init__(self, detail: str = "Resource not found.", code: str = "NOT_FOUND") -> None:
        super().__init__(detail=detail, status_code=status.HTTP_404_NOT_FOUND, code=code)


class ConflictError(AppError):
    def __init__(self, detail: str, code: str = "CONFLICT") -> None:
        super().__init__(detail=detail, status_code=status.HTTP_409_CONFLICT, code=code)


class ExternalServiceError(AppError):
    def __init__(self, detail: str, code: str = "EXTERNAL_SERVICE_UNAVAILABLE") -> None:
        super().__init__(detail=detail, status_code=status.HTTP_503_SERVICE_UNAVAILABLE, code=code)


def register_exception_handlers(app: FastAPI) -> None:
    """Register global exception handlers that never leak internal stack traces."""

    @app.exception_handler(AppError)
    async def handle_app_error(_request: Request, exc: AppError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.detail, "code": exc.code},
        )

    @app.exception_handler(HTTPException)
    async def handle_http_exception(_request: Request, exc: HTTPException) -> JSONResponse:
        detail = exc.detail if isinstance(exc.detail, str) else str(exc.detail)
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": detail, "code": f"HTTP_{exc.status_code}"},
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        _request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        errors = [
            f"{'.'.join(str(loc) for loc in err['loc'])}: {err['msg']}" for err in exc.errors()
        ]
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={
                "detail": "; ".join(errors) or "Validation error.",
                "code": "VALIDATION_ERROR",
            },
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(_request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled server exception: %s", exc)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "detail": "An unexpected internal error occurred.",
                "code": "INTERNAL_SERVER_ERROR",
            },
        )
