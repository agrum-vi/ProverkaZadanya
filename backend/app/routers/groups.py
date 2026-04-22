from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID
from app.core.database import get_db
from app.models.user import User, UserRole
from app.models.group import Group, user_groups
from app.schemas.group import (
    GroupCreate, GroupResponse, GroupUpdate,
    StudentAddRequest, StudentResponse, GroupDetailResponse
)
from app.dependencies import get_current_user, require_teacher_or_admin, check_group_access

router = APIRouter(prefix="/api/groups", tags=["groups"])


@router.post("", response_model=GroupResponse, status_code=status.HTTP_201_CREATED)
async def create_group(
    group_data: GroupCreate,
    current_user: User = Depends(require_teacher_or_admin),
    db: Session = Depends(get_db)
):
    """Создать новую группу (только для учителей)"""
    existing = db.query(Group).filter(
        Group.name == group_data.name,
        Group.teacher_id == current_user.id
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Группа с таким именем уже существует"
        )
    
    new_group = Group(
        name=group_data.name,
        description=group_data.description,
        teacher_id=current_user.id
    )
    
    db.add(new_group)
    db.commit()
    db.refresh(new_group)
    
    return GroupResponse(
        id=new_group.id,
        name=new_group.name,
        description=new_group.description,
        teacher_id=new_group.teacher_id,
        teacher_name=current_user.full_name,
        student_count=0,
        created_at=new_group.created_at
    )


@router.get("", response_model=List[GroupResponse])
async def get_groups(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Получить список групп"""
    if current_user.role == UserRole.TEACHER:
        groups = db.query(Group).filter(Group.teacher_id == current_user.id).all()
    else:
        groups = current_user.groups
    
    result = []
    for group in groups:
        student_count = db.query(user_groups).filter(
            user_groups.c.group_id == group.id
        ).count()
        
        result.append(GroupResponse(
            id=group.id,
            name=group.name,
            description=group.description,
            teacher_id=group.teacher_id,
            teacher_name=group.teacher.full_name if group.teacher else None,
            student_count=student_count,
            created_at=group.created_at
        ))
    
    return result


@router.get("/{group_id}", response_model=GroupDetailResponse)
async def get_group(
    group_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Получить детальную информацию о группе"""
    group = check_group_access(group_id, current_user, db)
    
    students = db.query(User).join(
        user_groups, User.id == user_groups.c.user_id
    ).filter(
        user_groups.c.group_id == group_id,
        User.role == UserRole.STUDENT
    ).all()
    
    return GroupDetailResponse(
        id=group.id,
        name=group.name,
        description=group.description,
        teacher_id=group.teacher_id,
        teacher_name=group.teacher.full_name if group.teacher else None,
        students=[
            StudentResponse(
                id=s.id,
                email=s.email,
                full_name=s.full_name,
                created_at=s.created_at
            )
            for s in students
        ],
        created_at=group.created_at
    )


@router.put("/{group_id}", response_model=GroupResponse)
async def update_group(
    group_id: UUID,
    group_data: GroupUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Обновить группу"""
    group = check_group_access(group_id, current_user, db)
    
    if current_user.role != UserRole.TEACHER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Только учитель может редактировать группу"
        )
    
    if group_data.name:
        group.name = group_data.name
    if group_data.description is not None:
        group.description = group_data.description
    
    db.commit()
    db.refresh(group)
    
    student_count = db.query(user_groups).filter(
        user_groups.c.group_id == group_id
    ).count()
    
    return GroupResponse(
        id=group.id,
        name=group.name,
        description=group.description,
        teacher_id=group.teacher_id,
        teacher_name=group.teacher.full_name if group.teacher else None,
        student_count=student_count,
        created_at=group.created_at
    )


@router.delete("/{group_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_group(
    group_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Удалить группу"""
    group = check_group_access(group_id, current_user, db)
    
    if current_user.role != UserRole.TEACHER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Только учитель может удалить группу"
        )
    
    db.delete(group)
    db.commit()
    
    return None


@router.post("/{group_id}/add-student", response_model=StudentResponse, status_code=status.HTTP_201_CREATED)
async def add_student_to_group(
    group_id: UUID,
    student_data: StudentAddRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Добавить ученика в группу"""
    group = check_group_access(group_id, current_user, db)
    
    if current_user.role != UserRole.TEACHER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Только учитель может добавлять учеников"
        )
    
    existing_student = db.query(User).filter(User.email == student_data.student_email).first()
    
    if existing_student:
        if existing_student.role != UserRole.STUDENT:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Пользователь с таким email уже существует и не является учеником"
            )
        
        already_in_group = db.query(user_groups).filter(
            user_groups.c.user_id == existing_student.id,
            user_groups.c.group_id == group_id
        ).first()
        
        if already_in_group:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Ученик уже в этой группе"
            )
        
        db.execute(user_groups.insert().values(
            user_id=existing_student.id,
            group_id=group_id
        ))
        db.commit()
        db.refresh(existing_student)
        
        return StudentResponse(
            id=existing_student.id,
            email=existing_student.email,
            full_name=existing_student.full_name,
            created_at=existing_student.created_at
        )
    else:
        from app.core.security import get_password_hash
        
        new_student = User(
            email=student_data.student_email,
            full_name=student_data.student_full_name,
            role=UserRole.STUDENT,
            password_hash=get_password_hash(student_data.password)
        )
        
        db.add(new_student)
        db.flush()
        
        db.execute(user_groups.insert().values(
            user_id=new_student.id,
            group_id=group_id
        ))
        
        db.commit()
        db.refresh(new_student)
        
        return StudentResponse(
            id=new_student.id,
            email=new_student.email,
            full_name=new_student.full_name,
            created_at=new_student.created_at
        )


@router.delete("/{group_id}/students/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_student_from_group(
    group_id: UUID,
    student_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Удалить ученика из группы"""
    group = check_group_access(group_id, current_user, db)
    
    if current_user.role != UserRole.TEACHER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Только учитель может удалять учеников"
        )
    
    db.execute(user_groups.delete().where(
        user_groups.c.user_id == student_id,
        user_groups.c.group_id == group_id
    ))
    db.commit()
    
    return None


@router.get("/{group_id}/students", response_model=List[StudentResponse])
async def get_group_students(
    group_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Получить список учеников группы"""
    group = check_group_access(group_id, current_user, db)
    
    students = db.query(User).join(
        user_groups, User.id == user_groups.c.user_id
    ).filter(
        user_groups.c.group_id == group_id,
        User.role == UserRole.STUDENT
    ).all()
    
    return [
        StudentResponse(
            id=s.id,
            email=s.email,
            full_name=s.full_name,
            created_at=s.created_at
        )
        for s in students
    ]