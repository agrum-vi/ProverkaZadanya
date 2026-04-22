"""Скрипт для создания тестовых данных"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import get_engine, Base
from app.core.security import get_password_hash
from app.models.user import User, UserRole
from app.models.group import Group, user_groups
from sqlalchemy.orm import sessionmaker

def init_db():
    engine = get_engine()
    Base.metadata.create_all(bind=engine)
    
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()
    
    try:
        existing = db.query(User).first()
        if existing:
            print("База данных уже содержит пользователей")
            return
        
        teacher = User(
            email="teacher@test.com",
            full_name="Тестовый Учитель",
            role=UserRole.TEACHER,
            password_hash=get_password_hash("teacher123")
        )
        db.add(teacher)
        db.commit()
        db.refresh(teacher)
        print(f"Создан учитель: email=teacher@test.com, password=teacher123")
        
        student = User(
            email="student@test.com",
            full_name="Тестовый Ученик",
            role=UserRole.STUDENT,
            password_hash=get_password_hash("student123")
        )
        db.add(student)
        db.commit()
        db.refresh(student)
        print(f"Создан ученик: email=student@test.com, password=student123")
        
        group = Group(
            name="Тестовая группа",
            description="Группа для тестирования",
            teacher_id=teacher.id
        )
        db.add(group)
        db.commit()
        db.refresh(group)
        print(f"Создана группа: {group.name}")
        
        db.execute(user_groups.insert().values(user_id=student.id, group_id=group.id))
        db.commit()
        print("Ученик добавлен в группу")
        
        print("\nГотово! Можно войти с одним из аккаунтов выше.")
        
    except Exception as e:
        print(f"Ошибка: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    init_db()