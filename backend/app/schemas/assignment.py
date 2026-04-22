from pydantic import BaseModel, Field
from typing import Optional, Any
from datetime import datetime
from uuid import UUID


class TestCase(BaseModel):
    input_data: str
    expected_output: str
    description: Optional[str] = None


class AssignmentCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    description: str = Field(..., min_length=10)
    language: str = Field(default="python", min_length=2, max_length=50)
    test_cases: Optional[list[TestCase]] = None
    starter_code: Optional[str] = None
    duration_minutes: Optional[int] = Field(None, gt=0)
    deadline: Optional[datetime] = None
    max_grade: int = Field(default=100, gt=0, le=100)
    group_id: UUID


class AssignmentUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=2, max_length=255)
    description: Optional[str] = None
    language: Optional[str] = Field(None, min_length=2, max_length=50)
    test_cases: Optional[list[TestCase]] = None
    starter_code: Optional[str] = None
    duration_minutes: Optional[int] = Field(None, gt=0)
    deadline: Optional[datetime] = None
    max_grade: Optional[int] = Field(None, gt=0, le=100)
    is_active: Optional[bool] = None
    group_id: Optional[UUID] = None


class AssignmentResponse(BaseModel):
    id: UUID
    title: str
    description: str
    language: str
    test_cases: Optional[list[dict]] = None
    starter_code: Optional[str] = None
    duration_minutes: Optional[int] = None
    deadline: Optional[datetime] = None
    max_grade: int
    is_active: bool
    creator_id: UUID
    creator_name: str
    group_id: UUID
    group_name: str
    submission_count: int = 0
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class AssignmentDetailResponse(AssignmentResponse):
    submissions: Optional[list[dict]] = None