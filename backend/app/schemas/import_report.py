"""Bulk import report and OpenTDB import schemas."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class RejectedRowDetail(BaseModel):
    line_number: int
    raw_content: str
    error_reason: str


class ImportReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    report_id: int
    quiz_id: int
    filename: str
    total_rows: int
    accepted_count: int
    rejected_count: int
    rejected_rows: list[RejectedRowDetail]
    accepted_ids: list[int]
    created_at: datetime


class OpenTdbImportResponse(BaseModel):
    quiz_id: int
    imported_count: int
    accepted_ids: list[int]
    source: str = "OPENTDB"
