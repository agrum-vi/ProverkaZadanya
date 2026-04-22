from sqlalchemy import Column, String, DateTime, Enum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base
import uuid
import enum

class UserRole(str, enum.Enum):
    TEACHER = "teacher"
    STUDENT = "student"

class User(Base):
    __tablename__ = "users"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String, nullable=False)
    role = Column(Enum(UserRole), nullable=False)
    password_hash = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    groups = relationship("Group", secondary="user_groups", back_populates="students")
    created_assignments = relationship("Assignment", foreign_keys="Assignment.creator_id", back_populates="creator")
    submissions = relationship("Submission", foreign_keys="Submission.student_id", back_populates="student")
    graded_submissions = relationship("Submission", foreign_keys="Submission.graded_by", back_populates="grader")