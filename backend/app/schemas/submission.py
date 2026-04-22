from pydantic import BaseModel, Field
from typing import Optional, Any
from datetime import datetime
from uuid import UUID
from app.models.submission import SubmissionStatus


class SubmissionCreate(BaseModel):
    assignment_id: UUID
    code: str = Field(..., min_length=1)


class SubmissionUpdate(BaseModel):
    code: str = Field(..., min_length=1)
    analytics_data: Optional[dict] = None


class SubmissionResponse(BaseModel):
    id: UUID
    assignment_id: UUID
    assignment_title: Optional[str] = None
    student_id: UUID
    student_name: Optional[str] = None
    code: str
    version: int
    status: SubmissionStatus
    grade: Optional[int] = None
    auto_grade: Optional[int] = None
    teacher_comments: Optional[str] = None
    analytics_data: Optional[dict] = None
    started_at: Optional[datetime] = None
    submitted_at: Optional[datetime] = None
    graded_at: Optional[datetime] = None
    graded_by_name: Optional[str] = None
    extended_deadline: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class GradeRequest(BaseModel):
    grade: int = Field(..., ge=0, le=100)
    teacher_comments: Optional[str] = None


class SubmissionListResponse(BaseModel):
    total: int
    page: int
    page_size: int
    submissions: list[SubmissionResponse]


class SubmissionHistoryResponse(BaseModel):
    versions: list[SubmissionResponse]
    total_versions: int