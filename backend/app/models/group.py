from sqlalchemy import Column, String, Text, ForeignKey, Table, DateTime
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base
import uuid

# Association table for many-to-many relationship between users and groups
user_groups = Table(
    "user_groups",
    Base.metadata,
    Column("user_id", UUID(as_uuid=True), ForeignKey("users.id")),
    Column("group_id", UUID(as_uuid=True), ForeignKey("groups.id"))
)

class Group(Base):
    __tablename__ = "groups"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String, nullable=False)
    description = Column(Text)
    teacher_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    teacher = relationship("User", foreign_keys=[teacher_id])
    students = relationship("User", secondary=user_groups, back_populates="groups")
    assignments = relationship("Assignment", back_populates="group")