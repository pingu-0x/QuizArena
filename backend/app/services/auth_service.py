"""Authentication and user self-service profile business logic."""

from decimal import Decimal

from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, UnauthorizedError
from app.core.security import create_access_token, hash_password, verify_password
from app.models.enums import UserRole
from app.models.user import User
from app.repositories.tentative_repository import TentativeRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import (
    AuthTokenResponse,
    LoginRequest,
    RegisterRequest,
    UserProfileUpdate,
    UserResponse,
)


class AuthService:
    """Handles user registration, authentication, JWT issuance, and own-profile updates."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.user_repo = UserRepository(db)
        self.tentative_repo = TentativeRepository(db)

    def _to_user_response(self, user: User) -> UserResponse:
        total_points = (
            self.tentative_repo.get_student_total_points(user.id)
            if user.role == UserRole.ETUDIANT
            else Decimal("0.00")
        )
        return UserResponse(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            role=user.role,
            avatar_url=user.avatar_url,
            bio=user.bio,
            total_points=total_points,
            created_at=user.created_at,
        )

    def get_profile(self, current_user: User) -> UserResponse:
        """Return full authenticated user profile including total earned points."""
        return self._to_user_response(current_user)

    def register(self, payload: RegisterRequest) -> AuthTokenResponse:
        normalized_email = payload.email.lower().strip()
        if self.user_repo.get_by_email(normalized_email) is not None:
            raise ConflictError(
                "An account with this email already exists.",
                code="EMAIL_ALREADY_REGISTERED",
            )

        user = User(
            email=normalized_email,
            full_name=payload.full_name.strip(),
            password_hash=hash_password(payload.password),
            role=payload.role,
        )
        self.user_repo.create(user)
        self.db.commit()

        token = create_access_token(user_id=user.id, role=user.role.value, email=user.email)
        return AuthTokenResponse(access_token=token, user=self._to_user_response(user))

    def login(self, payload: LoginRequest) -> AuthTokenResponse:
        user = self.user_repo.get_by_email(payload.email.lower().strip())
        if user is None or not verify_password(payload.password, user.password_hash):
            raise UnauthorizedError(
                "Invalid email or password.",
                code="INVALID_CREDENTIALS",
            )

        token = create_access_token(user_id=user.id, role=user.role.value, email=user.email)
        return AuthTokenResponse(access_token=token, user=self._to_user_response(user))

    def update_own_profile(
        self,
        current_user: User,
        payload: UserProfileUpdate,
    ) -> UserResponse:
        """Update only the authenticated user's mutable profile fields."""
        updates = payload.model_dump(exclude_unset=True)
        if "full_name" in updates and updates["full_name"] is not None:
            current_user.full_name = updates["full_name"]
        if "avatar_url" in updates:
            current_user.avatar_url = updates["avatar_url"]
        if "bio" in updates:
            current_user.bio = updates["bio"]

        self.db.add(current_user)
        self.db.commit()
        self.db.refresh(current_user)
        return self._to_user_response(current_user)
