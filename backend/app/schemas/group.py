from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from uuid import UUID


class GroupCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    description: Optional[str] = None


class GroupUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=100)
    description: Optional[str] = None


class StudentAddRequest(BaseModel):
    student_email: str
    student_full_name: str
    password: str = Field(..., min_length=8)


class StudentResponse(BaseModel):
    id: UUID
    email: str
    full_name: str
    created_at: datetime

    class Config:
        from_attributes = True


class GroupResponse(BaseModel):
    id: UUID
    name: str
    description: Optional[str] = None
    teacher_id: UUID
    teacher_name: Optional[str] = None
    student_count: int = 0
    created_at: datetime

    class Config:
        from_attributes = True


class GroupDetailResponse(BaseModel):
    id: UUID
    name: str
    description: Optional[str] = None
    teacher_id: UUID
    teacher_name: Optional[str] = None
    students: list[StudentResponse] = []
    created_at: datetime

    class Config:
        from_attributes = True