"""Script to create test users for the platform."""
import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy.orm import Session
from app.core.database import get_engine, Base, get_session_factory
from app.models.user import User, UserRole
from app.models.group import Group
from app.core.security import get_password_hash

def create_test_users():
    """Create test teacher and student users."""
    engine = get_engine()
    Base.metadata.create_all(bind=engine)
    SessionLocal = get_session_factory()
    
    db = SessionLocal()
    try:
        # Check if users already exist
        existing_teacher = db.query(User).filter(User.email == "teacher@test.com").first()
        if existing_teacher:
            print("Teacher user already exists")
        else:
            teacher = User(
                email="teacher@test.com",
                full_name="Test Teacher",
                role=UserRole.TEACHER,
                password_hash=get_password_hash("teacher123")
            )
            db.add(teacher)
            db.commit()
            print("Created teacher: teacher@test.com / teacher123")
        
        existing_student = db.query(User).filter(User.email == "student@test.com").first()
        if existing_student:
            print("Student user already exists")
        else:
            student = User(
                email="student@test.com",
                full_name="Test Student",
                role=UserRole.STUDENT,
                password_hash=get_password_hash("student123")
            )
            db.add(student)
            db.commit()
            print("Created student: student@test.com / student123")
        
        print("\nTest users created successfully!")
        print("\nTeacher login: teacher@test.com / teacher123")
        print("Student login: student@test.com / student123")
        
    except Exception as e:
        db.rollback()
        print(f"Error creating users: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    create_test_users()