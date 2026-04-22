from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID
from datetime import datetime
from app.core.database import get_db
from app.models.user import User, UserRole
from app.models.group import Group, user_groups
from app.models.assignment import Assignment
from app.models.submission import Submission, SubmissionStatus
from app.schemas.assignment import (
    AssignmentCreate, AssignmentResponse, AssignmentUpdate
)
from app.dependencies import get_current_user, require_teacher_or_admin, check_group_access

router = APIRouter(prefix="/api/assignments", tags=["assignments"])


@router.post("", response_model=AssignmentResponse, status_code=status.HTTP_201_CREATED)
async def create_assignment(
    assignment_data: AssignmentCreate,
    current_user: User = Depends(require_teacher_or_admin),
    db: Session = Depends(get_db)
):
    """Создать новое задание"""
    group = check_group_access(assignment_data.group_id, current_user, db)
    
    new_assignment = Assignment(
        title=assignment_data.title,
        description=assignment_data.description,
        language=assignment_data.language,
        test_cases=[tc.model_dump() for tc in assignment_data.test_cases] if assignment_data.test_cases else None,
        starter_code=assignment_data.starter_code,
        duration_minutes=assignment_data.duration_minutes,
        deadline=assignment_data.deadline,
        max_grade=assignment_data.max_grade,
        creator_id=current_user.id,
        group_id=assignment_data.group_id
    )
    
    db.add(new_assignment)
    db.commit()
    db.refresh(new_assignment)
    
    return AssignmentResponse(
        id=new_assignment.id,
        title=new_assignment.title,
        description=new_assignment.description,
        language=new_assignment.language,
        test_cases=new_assignment.test_cases,
        starter_code=new_assignment.starter_code,
        duration_minutes=new_assignment.duration_minutes,
        deadline=new_assignment.deadline,
        max_grade=new_assignment.max_grade,
        is_active=new_assignment.is_active,
        creator_id=new_assignment.creator_id,
        creator_name=current_user.full_name,
        group_id=new_assignment.group_id,
        group_name=group.name,
        submission_count=0,
        created_at=new_assignment.created_at,
        updated_at=new_assignment.updated_at
    )


@router.get("", response_model=List[AssignmentResponse])
async def get_assignments(
    current_user: User = Depends(get_current_user),
    group_id: Optional[UUID] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: Session = Depends(get_db)
):
    """Получить список заданий"""
    query = db.query(Assignment)
    
    if current_user.role == UserRole.TEACHER:
        query = query.filter(Assignment.creator_id == current_user.id)
    else:
        user_group_ids = [g.id for g in current_user.groups]
        query = query.filter(Assignment.group_id.in_(user_group_ids))
    
    if group_id:
        query = query.filter(Assignment.group_id == group_id)
    
    if is_active is not None:
        query = query.filter(Assignment.is_active == is_active)
    
    assignments = query.order_by(Assignment.created_at.desc()).all()
    
    result = []
    for assignment in assignments:
        group = db.query(Group).filter(Group.id == assignment.group_id).first()
        submission_count = db.query(Submission).filter(
            Submission.assignment_id == assignment.id
        ).count()
        
        result.append(AssignmentResponse(
            id=assignment.id,
            title=assignment.title,
            description=assignment.description,
            language=assignment.language,
            test_cases=assignment.test_cases,
            starter_code=assignment.starter_code,
            duration_minutes=assignment.duration_minutes,
            deadline=assignment.deadline,
            max_grade=assignment.max_grade,
            is_active=assignment.is_active,
            creator_id=assignment.creator_id,
            creator_name=assignment.creator.full_name if assignment.creator else None,
            group_id=assignment.group_id,
            group_name=group.name if group else None,
            submission_count=submission_count,
            created_at=assignment.created_at,
            updated_at=assignment.updated_at
        ))
    
    return result


@router.get("/{assignment_id}", response_model=AssignmentResponse)
async def get_assignment(
    assignment_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Получить задание по ID"""
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    
    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Задание не найдено"
        )
    
    if current_user.role == UserRole.TEACHER:
        if assignment.creator_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Нет доступа к этому заданию"
            )
    else:
        user_group_ids = [g.id for g in current_user.groups]
        if assignment.group_id not in user_group_ids:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Нет доступа к этому заданию"
            )
    
    group = db.query(Group).filter(Group.id == assignment.group_id).first()
    submission_count = db.query(Submission).filter(
        Submission.assignment_id == assignment_id
    ).count()
    
    return AssignmentResponse(
        id=assignment.id,
        title=assignment.title,
        description=assignment.description,
        language=assignment.language,
        test_cases=assignment.test_cases,
        starter_code=assignment.starter_code,
        duration_minutes=assignment.duration_minutes,
        deadline=assignment.deadline,
        max_grade=assignment.max_grade,
        is_active=assignment.is_active,
        creator_id=assignment.creator_id,
        creator_name=assignment.creator.full_name if assignment.creator else None,
        group_id=assignment.group_id,
        group_name=group.name if group else None,
        submission_count=submission_count,
        created_at=assignment.created_at,
        updated_at=assignment.updated_at
    )


@router.put("/{assignment_id}", response_model=AssignmentResponse)
async def update_assignment(
    assignment_id: UUID,
    assignment_data: AssignmentUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Обновить задание"""
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    
    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Задание не найдено"
        )
    
    if assignment.creator_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Только автор может редактировать задание"
        )
    
    update_fields = assignment_data.model_dump(exclude_unset=True)
    
    if "test_cases" in update_fields and update_fields["test_cases"]:
        update_fields["test_cases"] = [tc.model_dump() for tc in update_fields["test_cases"]]
    
    if "group_id" in update_fields:
        group = check_group_access(update_fields["group_id"], current_user, db)
    
    for field, value in update_fields.items():
        setattr(assignment, field, value)
    
    db.commit()
    db.refresh(assignment)
    
    group = db.query(Group).filter(Group.id == assignment.group_id).first()
    submission_count = db.query(Submission).filter(
        Submission.assignment_id == assignment_id
    ).count()
    
    return AssignmentResponse(
        id=assignment.id,
        title=assignment.title,
        description=assignment.description,
        language=assignment.language,
        test_cases=assignment.test_cases,
        starter_code=assignment.starter_code,
        duration_minutes=assignment.duration_minutes,
        deadline=assignment.deadline,
        max_grade=assignment.max_grade,
        is_active=assignment.is_active,
        creator_id=assignment.creator_id,
        creator_name=assignment.creator.full_name if assignment.creator else None,
        group_id=assignment.group_id,
        group_name=group.name if group else None,
        submission_count=submission_count,
        created_at=assignment.created_at,
        updated_at=assignment.updated_at
    )


@router.delete("/{assignment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_assignment(
    assignment_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Удалить задание"""
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    
    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Задание не найдено"
        )
    
    if assignment.creator_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Только автор может удалить задание"
        )
    
    db.delete(assignment)
    db.commit()
    
    return None


@router.post("/{assignment_id}/start", response_model=dict)
async def start_assignment(
    assignment_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Начать выполнение задания"""
    if current_user.role != UserRole.STUDENT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Только ученики могут начать выполнение"
        )
    
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    
    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Задание не найдено"
        )
    
    user_group_ids = [g.id for g in current_user.groups]
    if assignment.group_id not in user_group_ids:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Нет доступа к этому заданию"
        )
    
    # Проверяем дедлайн (учитель может продлить для конкретного студента)
    if assignment.deadline and assignment.deadline < datetime.utcnow():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Срок выполнения задания истёк. Обратитесь к учителю для продления."
        )
    
    existing_submission = db.query(Submission).filter(
        Submission.assignment_id == assignment_id,
        Submission.student_id == current_user.id,
        Submission.status == SubmissionStatus.DRAFT
    ).first()
    
    if existing_submission:
        return {
            "message": "Черновик уже существует",
            "submission_id": str(existing_submission.id),
            "extended_deadline": existing_submission.extended_deadline.isoformat() if existing_submission.extended_deadline else None
        }
    
    new_submission = Submission(
        assignment_id=assignment_id,
        student_id=current_user.id,
        code=assignment.starter_code or "",
        version=1,
        status=SubmissionStatus.DRAFT,
        started_at=datetime.utcnow()
    )
    
    db.add(new_submission)
    db.commit()
    db.refresh(new_submission)
    
    return {
        "message": "Выполнение начато",
        "submission_id": str(new_submission.id),
        "started_at": new_submission.started_at.isoformat() if new_submission.started_at else None,
        "duration_minutes": assignment.duration_minutes,
        "deadline": assignment.deadline.isoformat() if assignment.deadline else None
    }
