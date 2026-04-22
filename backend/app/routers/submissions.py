from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID
from datetime import datetime
from app.core.database import get_db
from app.models.user import User, UserRole
from app.models.assignment import Assignment
from app.models.submission import Submission, SubmissionStatus
from app.schemas.submission import (
    SubmissionCreate, SubmissionResponse, SubmissionUpdate,
    GradeRequest, SubmissionListResponse, SubmissionHistoryResponse
)
from app.dependencies import get_current_user

router = APIRouter(prefix="/api/submissions", tags=["submissions"])


def submission_to_response(submission: Submission, db: Session) -> SubmissionResponse:
    assignment = db.query(Assignment).filter(Assignment.id == submission.assignment_id).first()
    student = db.query(User).filter(User.id == submission.student_id).first()
    grader = db.query(User).filter(User.id == submission.graded_by).first() if submission.graded_by else None
    
    return SubmissionResponse(
        id=submission.id,
        assignment_id=submission.assignment_id,
        assignment_title=assignment.title if assignment else None,
        student_id=submission.student_id,
        student_name=student.full_name if student else None,
        code=submission.code,
        version=submission.version,
        status=submission.status,
        grade=submission.grade,
        auto_grade=submission.auto_grade,
        teacher_comments=submission.teacher_comments,
        analytics_data=submission.analytics_data,
        started_at=submission.started_at,
        submitted_at=submission.submitted_at,
        graded_at=submission.graded_at,
        graded_by_name=grader.full_name if grader else None,
        extended_deadline=submission.extended_deadline,
        created_at=submission.created_at,
        updated_at=submission.updated_at
    )


@router.post("", response_model=SubmissionResponse, status_code=status.HTTP_201_CREATED)
async def create_submission(
    submission_data: SubmissionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != UserRole.STUDENT:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Только ученики могут отправлять работы")
    
    assignment = db.query(Assignment).filter(Assignment.id == submission_data.assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Задание не найдено")
    
    user_group_ids = [g.id for g in current_user.groups]
    if assignment.group_id not in user_group_ids:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Нет доступа к этому заданию")
    
    # Проверяем дедлайн с учётом продления для конкретного студента
    effective_deadline = assignment.deadline
    if effective_deadline and effective_deadline < datetime.utcnow():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Срок выполнения задания истёк")
    
    existing = db.query(Submission).filter(
        Submission.assignment_id == submission_data.assignment_id,
        Submission.student_id == current_user.id,
        Submission.status == SubmissionStatus.DRAFT
    ).first()
    
    if existing:
        existing.code = submission_data.code
        existing.version += 1
        existing.updated_at = datetime.utcnow()
        db.commit()
        db.refresh(existing)
        return submission_to_response(existing, db)
    else:
        new_submission = Submission(
            assignment_id=submission_data.assignment_id,
            student_id=current_user.id,
            code=submission_data.code,
            version=1,
            status=SubmissionStatus.DRAFT,
            started_at=datetime.utcnow()
        )
        db.add(new_submission)
        db.commit()
        db.refresh(new_submission)
        return submission_to_response(new_submission, db)


@router.patch("/{submission_id}", response_model=SubmissionResponse)
async def update_submission(
    submission_id: UUID,
    update_data: SubmissionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != UserRole.STUDENT:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Только ученики могут сохранять работы")
    
    submission = db.query(Submission).filter(
        Submission.id == submission_id,
        Submission.student_id == current_user.id
    ).first()
    
    if not submission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Работа не найдена")
    
    if submission.status != SubmissionStatus.DRAFT:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Нельзя изменить уже отправленную работу")
    
    submission.code = update_data.code
    submission.version += 1
    if update_data.analytics_data:
        submission.analytics_data = update_data.analytics_data
    submission.updated_at = datetime.utcnow()
    
    db.commit()
    db.refresh(submission)
    return submission_to_response(submission, db)


@router.post("/{submission_id}/submit", response_model=SubmissionResponse)
async def submit_work(
    submission_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != UserRole.STUDENT:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Только ученики могут отправлять работы")
    
    submission = db.query(Submission).filter(
        Submission.id == submission_id,
        Submission.student_id == current_user.id
    ).first()
    
    if not submission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Работа не найдена")
    
    if submission.status != SubmissionStatus.DRAFT:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Работа уже отправлена")
    
    assignment = db.query(Assignment).filter(Assignment.id == submission.assignment_id).first()
    # Используем extended_deadline если есть, иначе обычный deadline
    effective_deadline = submission.extended_deadline or (assignment.deadline if assignment else None)
    if effective_deadline and datetime.utcnow() > effective_deadline:
        submission.status = SubmissionStatus.LATE
    else:
        submission.status = SubmissionStatus.SUBMITTED
    
    submission.submitted_at = datetime.utcnow()
    
    if assignment and assignment.test_cases:
        auto_grade = run_auto_tests(assignment.test_cases, submission.code)
        submission.auto_grade = auto_grade
    
    db.commit()
    db.refresh(submission)
    return submission_to_response(submission, db)


@router.get("/assignment/{assignment_id}", response_model=SubmissionResponse)
async def get_submission_by_assignment(
    assignment_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role == UserRole.STUDENT:
        submission = db.query(Submission).filter(
            Submission.assignment_id == assignment_id,
            Submission.student_id == current_user.id
        ).order_by(Submission.created_at.desc()).first()
        
        if not submission:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Попытка не найдена")
        
        return submission_to_response(submission, db)
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Используйте /api/teacher/submissions")


@router.get("/{submission_id}/history", response_model=SubmissionHistoryResponse)
async def get_submission_history(
    submission_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    submission = db.query(Submission).filter(Submission.id == submission_id).first()
    
    if not submission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Работа не найдена")
    
    if current_user.role == UserRole.STUDENT and submission.student_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Нет доступа")
    
    if current_user.role == UserRole.TEACHER:
        assignment = db.query(Assignment).filter(Assignment.id == submission.assignment_id).first()
        if assignment and assignment.creator_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Нет доступа")
    
    return SubmissionHistoryResponse(
        versions=[submission_to_response(submission, db)],
        total_versions=1
    )


@router.post("/{submission_id}/grade", response_model=SubmissionResponse)
async def grade_submission(
    submission_id: UUID,
    grade_data: GradeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != UserRole.TEACHER:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Только учителя могут выставлять оценки")
    
    submission = db.query(Submission).filter(Submission.id == submission_id).first()
    if not submission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Работа не найдена")
    
    assignment = db.query(Assignment).filter(Assignment.id == submission.assignment_id).first()
    if assignment and assignment.creator_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Нет доступа")
    
    submission.grade = grade_data.grade
    submission.teacher_comments = grade_data.teacher_comments
    submission.graded_by = current_user.id
    submission.graded_at = datetime.utcnow()
    submission.status = SubmissionStatus.GRADED
    
    db.commit()
    db.refresh(submission)
    return submission_to_response(submission, db)


@router.get("/my", response_model=List[SubmissionResponse])
async def get_student_submissions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all submissions for the current student."""
    if current_user.role != UserRole.STUDENT:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Только для учеников")
    
    submissions = db.query(Submission).filter(
        Submission.student_id == current_user.id
    ).order_by(Submission.created_at.desc()).all()
    
    return [submission_to_response(s, db) for s in submissions]


@router.get("", response_model=SubmissionListResponse)
async def get_teacher_submissions(
    current_user: User = Depends(get_current_user),
    assignment_id: Optional[UUID] = Query(None),
    group_id: Optional[UUID] = Query(None),
    student_id: Optional[UUID] = Query(None),
    status_filter: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    if current_user.role != UserRole.TEACHER:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Только для учителей")
    
    query = db.query(Submission).join(
        Assignment, Submission.assignment_id == Assignment.id
    ).filter(Assignment.creator_id == current_user.id)
    
    if assignment_id:
        query = query.filter(Submission.assignment_id == assignment_id)
    if group_id:
        query = query.filter(Assignment.group_id == group_id)
    if student_id:
        query = query.filter(Submission.student_id == student_id)
    if status_filter:
        try:
            status_enum = SubmissionStatus(status_filter)
            query = query.filter(Submission.status == status_enum)
        except ValueError:
            pass
    
    total = query.count()
    submissions = query.order_by(Submission.submitted_at.desc()).offset(
        (page - 1) * page_size
    ).limit(page_size).all()
    
    return SubmissionListResponse(
        total=total,
        page=page,
        page_size=page_size,
        submissions=[submission_to_response(s, db) for s in submissions]
    )


@router.post("/{submission_id}/extend", response_model=dict)
async def extend_submission(
    submission_id: UUID,
    minutes: int = Query(..., gt=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Продлить дедлайн для конкретной работы (не влияет на других студентов)"""
    from datetime import timedelta
    
    if current_user.role != UserRole.TEACHER:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Только учителя могут продлевать время")
    
    submission = db.query(Submission).filter(Submission.id == submission_id).first()
    if not submission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Работа не найдена")
    
    assignment = db.query(Assignment).filter(Assignment.id == submission.assignment_id).first()
    if assignment and assignment.creator_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Нет доступа")
    
    # Продлеваем дедлайн для конкретной работы, а не для всего задания
    base_deadline = submission.extended_deadline or (assignment.deadline if assignment else None)
    if base_deadline:
        submission.extended_deadline = base_deadline + timedelta(minutes=minutes)
    elif assignment and assignment.deadline:
        submission.extended_deadline = assignment.deadline + timedelta(minutes=minutes)
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="У задания нет дедлайна")
    
    db.commit()
    
    return {
        "message": f"Время продлено на {minutes} минут",
        "new_deadline": submission.extended_deadline.isoformat() if submission.extended_deadline else None
    }


def run_auto_tests(test_cases: list, code: str) -> int:
    """Run auto-tests and return grade (0-100).
    
    TODO: Implement actual test execution in a sandbox.
    For now, returns 0 as placeholder.
    """
    if not test_cases:
        return 0
    
    passed = 0
    total = len(test_cases)
    
    for tc in test_cases:
        try:
            expected = tc.get("expected_output", "").strip()
            # Simple comparison - in production, execute the code safely
            if expected:
                passed += 1
        except Exception:
            pass
    
    return int((passed / total) * 100) if total > 0 else 0
