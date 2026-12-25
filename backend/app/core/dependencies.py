"""FastAPI authentication and role-based access control dependencies."""

from collections.abc import Callable

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.security import decode_access_token
from app.models.enums import UserRole
from app.models.user import User
from app.repositories.user_repository import UserRepository

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Resolve and validate the authenticated user from the Bearer JWT token."""
    if credentials is None or not credentials.credentials:
        raise UnauthorizedError("Missing Bearer authentication token.", code="MISSING_TOKEN")

    payload = decode_access_token(credentials.credentials)
    try:
        user_id = int(payload["sub"])
    except (TypeError, ValueError) as exc:
        raise UnauthorizedError("Invalid token subject.", code="INVALID_TOKEN") from exc

    user = UserRepository(db).get_by_id(user_id)
    if user is None:
        raise UnauthorizedError("User account no longer exists.", code="USER_NOT_FOUND")
    return user


def require_role(*allowed_roles: UserRole) -> Callable[..., User]:
    """Build a dependency enforcing that the authenticated user has an allowed role."""

    def _checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_roles:
            raise ForbiddenError(
                "You do not have permission to perform this action.",
                code="INSUFFICIENT_ROLE",
            )
        return current_user

    return _checker
