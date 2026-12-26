"""Authentication, self-service profile updates, and Cloudinary avatar upload logic."""

import io
from decimal import Decimal
from urllib.parse import parse_qs, quote_plus, urlparse

import cloudinary.uploader
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import (
    BadRequestError,
    ConflictError,
    ExternalServiceError,
    UnauthorizedError,
)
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

DICEBEAR_HOST = "api.dicebear.com"
MAX_AVATAR_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_AVATAR_MIME_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}


def build_dicebear_initials_url(full_name: str) -> str:
    """Build a DiceBear initials SVG URL seeded from the user's current full name."""
    encoded = quote_plus(full_name.strip())
    return f"https://api.dicebear.com/7.x/initials/svg?seed={encoded}&backgroundType=gradientLinear"


def is_dicebear_seed_url(url: str | None) -> bool:
    """Return True if url points to api.dicebear.com with a seed query parameter."""
    if not url or not isinstance(url, str):
        return False
    parsed = urlparse(url.strip())
    if parsed.netloc.lower() != DICEBEAR_HOST:
        return False
    query = parse_qs(parsed.query)
    return "seed" in query


def _has_valid_image_signature(raw_bytes: bytes) -> bool:
    """Validate magic bytes for JPEG, PNG, or WEBP image payloads."""
    if len(raw_bytes) < 12:
        return False
    is_jpeg = raw_bytes[:3] == b"\xff\xd8\xff"
    is_png = raw_bytes[:8] == b"\x89PNG\r\n\x1a\n"
    is_webp = raw_bytes[:4] == b"RIFF" and raw_bytes[8:12] == b"WEBP"
    return is_jpeg or is_png or is_webp


class AuthService:
    """Handles user registration, authentication, JWT issuance, and own-profile management."""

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

        cleaned_name = payload.full_name.strip()
        user = User(
            email=normalized_email,
            full_name=cleaned_name,
            password_hash=hash_password(payload.password),
            role=payload.role,
            avatar_url=build_dicebear_initials_url(cleaned_name),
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
        name_updated = False
        if "full_name" in updates and updates["full_name"] is not None:
            current_user.full_name = updates["full_name"]
            name_updated = True

        if "avatar_url" in updates:
            current_user.avatar_url = updates["avatar_url"]

        if name_updated and (
            not current_user.avatar_url or is_dicebear_seed_url(current_user.avatar_url)
        ):
            current_user.avatar_url = build_dicebear_initials_url(current_user.full_name)

        if "bio" in updates:
            current_user.bio = updates["bio"]

        self.db.add(current_user)
        self.db.commit()
        self.db.refresh(current_user)
        return self._to_user_response(current_user)

    def upload_own_avatar(
        self,
        current_user: User,
        *,
        content_type: str | None,
        raw_bytes: bytes,
    ) -> UserResponse:
        """Validate image bytes and upload user avatar to Cloudinary (quizarena/avatars)."""
        if not raw_bytes:
            raise BadRequestError("Uploaded image file is empty.", code="EMPTY_AVATAR_FILE")

        if len(raw_bytes) > MAX_AVATAR_BYTES:
            raise BadRequestError(
                "Avatar image exceeds the maximum allowed size of 5 MB.",
                code="AVATAR_TOO_LARGE",
            )

        normalized_mime = (content_type or "").lower().split(";")[0].strip()
        if normalized_mime not in ALLOWED_AVATAR_MIME_TYPES or not _has_valid_image_signature(
            raw_bytes
        ):
            raise BadRequestError(
                "Unsupported image format. Please upload a valid JPG, PNG, or WEBP image.",
                code="INVALID_IMAGE_TYPE",
            )

        settings = get_settings()
        if not settings.cloudinary_configured:
            raise ExternalServiceError(
                "Cloudinary avatar upload is not configured on the server.",
                code="CLOUDINARY_NOT_CONFIGURED",
            )

        try:
            result = cloudinary.uploader.upload(
                io.BytesIO(raw_bytes),
                folder="quizarena/avatars",
                public_id=f"user_{current_user.id}",
                overwrite=True,
                invalidate=True,
                resource_type="image",
                cloud_name=settings.CLOUDINARY_CLOUD_NAME.strip(),
                api_key=settings.CLOUDINARY_API_KEY.strip(),
                api_secret=settings.CLOUDINARY_API_SECRET.strip(),
            )
            secure_url = result.get("secure_url")
            if not secure_url:
                raise ValueError("Cloudinary response did not include secure_url.")
        except Exception as exc:
            raise ExternalServiceError(
                "Failed to upload avatar image to Cloudinary. Please try again.",
                code="CLOUDINARY_UPLOAD_FAILED",
            ) from exc

        current_user.avatar_url = str(secure_url)
        self.db.add(current_user)
        self.db.commit()
        self.db.refresh(current_user)
        return self._to_user_response(current_user)
