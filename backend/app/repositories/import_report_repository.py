"""ImportReport repository for ORM data access."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.import_report import ImportReport


class ImportReportRepository:
    """Handles persistence operations for ImportReport entities."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def create(self, report: ImportReport) -> ImportReport:
        self.db.add(report)
        self.db.flush()
        self.db.refresh(report)
        return report

    def list_by_quiz(self, quiz_id: int) -> list[ImportReport]:
        stmt = (
            select(ImportReport)
            .where(ImportReport.quiz_id == quiz_id)
            .order_by(ImportReport.created_at.desc(), ImportReport.id.desc())
        )
        return list(self.db.scalars(stmt).all())
