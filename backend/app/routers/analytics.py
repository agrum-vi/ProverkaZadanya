from fastapi import APIRouter, Depends, HTTPException, status, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional, Dict, Any
from uuid import UUID
from datetime import datetime, timedelta
from app.core.database import get_db
from app.models.user import User, UserRole
from app.models.group import Group, user_groups
from app.models.assignment import Assignment
from app.models.submission import Submission, SubmissionStatus
from app.dependencies import get_current_user, require_teacher_or_admin
import io
import csv

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/class/{group_id}", response_model=Dict[str, Any])
async def get_class_analytics(
    group_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != UserRole.TEACHER:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Только для учителей")
    
    group = db.query(Group).filter(Group.id == group_id, Group.teacher_id == current_user.id).first()
    if not group:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Группа не найдена")
    
    student_count = db.query(user_groups).filter(user_groups.c.group_id == group_id).count()
    assignment_count = db.query(Assignment).filter(Assignment.group_id == group_id).count()
    
    submissions = db.query(Submission).join(
        Assignment, Submission.assignment_id == Assignment.id
    ).filter(Assignment.group_id == group_id).all()
    
    total_submissions = len(submissions)
    graded_count = sum(1 for s in submissions if s.status == SubmissionStatus.GRADED)
    submitted_count = sum(1 for s in submissions if s.status == SubmissionStatus.SUBMITTED)
    late_count = sum(1 for s in submissions if s.status == SubmissionStatus.LATE)
    
    graded_submissions = [s for s in submissions if s.grade is not None]
    avg_grade = sum(s.grade for s in graded_submissions) / len(graded_submissions) if graded_submissions else 0
    
    students = db.query(User).join(
        user_groups, User.id == user_groups.c.user_id
    ).filter(user_groups.c.group_id == group_id, User.role == UserRole.STUDENT).all()
    
    student_stats = []
    for student in students:
        student_submissions = [s for s in submissions if s.student_id == student.id]
        student_graded = [s for s in student_submissions if s.grade is not None]
        student_avg = sum(s.grade for s in student_graded) / len(student_graded) if student_graded else None
        
        student_stats.append({
            "id": str(student.id),
            "name": student.full_name,
            "email": student.email,
            "total_submissions": len(student_submissions),
            "graded": len(student_graded),
            "average_grade": student_avg
        })
    
    return {
        "group_id": str(group_id),
        "group_name": group.name,
        "student_count": student_count,
        "assignment_count": assignment_count,
        "total_submissions": total_submissions,
        "graded": graded_count,
        "submitted": submitted_count,
        "late": late_count,
        "average_grade": round(avg_grade, 2),
        "students": student_stats
    }


@router.get("/student/{student_id}", response_model=Dict[str, Any])
async def get_student_analytics(
    student_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role == UserRole.TEACHER:
        student = db.query(User).join(
            user_groups, User.id == user_groups.c.user_id
        ).join(
            Group, Group.id == user_groups.c.group_id
        ).filter(User.id == student_id, Group.teacher_id == current_user.id).first()
    elif current_user.role == UserRole.STUDENT:
        if current_user.id != student_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Нет доступа")
        student = db.query(User).filter(User.id == student_id).first()
    else:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Недостаточно прав")
    
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ученик не найден")
    
    submissions = db.query(Submission).filter(Submission.student_id == student_id).all()
    
    total_submissions = len(submissions)
    graded_count = sum(1 for s in submissions if s.status == SubmissionStatus.GRADED)
    submitted_count = sum(1 for s in submissions if s.status == SubmissionStatus.SUBMITTED)
    late_count = sum(1 for s in submissions if s.status == SubmissionStatus.LATE)
    
    graded_submissions = [s for s in submissions if s.grade is not None]
    avg_grade = sum(s.grade for s in graded_submissions) / len(graded_submissions) if graded_submissions else 0
    
    assignment_stats = []
    for submission in submissions:
        assignment = db.query(Assignment).filter(Assignment.id == submission.assignment_id).first()
        assignment_stats.append({
            "assignment_id": str(submission.assignment_id),
            "assignment_title": assignment.title if assignment else None,
            "status": submission.status.value,
            "grade": submission.grade,
            "auto_grade": submission.auto_grade,
            "submitted_at": submission.submitted_at.isoformat() if submission.submitted_at else None,
            "graded_at": submission.graded_at.isoformat() if submission.graded_at else None
        })
    
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    daily_activity = db.query(
        func.date(Submission.created_at).label("date"),
        func.count(Submission.id).label("count")
    ).filter(Submission.student_id == student_id, Submission.created_at >= thirty_days_ago
    ).group_by(func.date(Submission.created_at)).all()
    
    activity_map = {str(row.date): row.count for row in daily_activity}
    
    return {
        "student_id": str(student_id),
        "student_name": student.full_name,
        "email": student.email,
        "total_submissions": total_submissions,
        "graded": graded_count,
        "submitted": submitted_count,
        "late": late_count,
        "average_grade": round(avg_grade, 2),
        "assignments": assignment_stats,
        "daily_activity": activity_map
    }


@router.get("/dashboard", response_model=Dict[str, Any])
async def get_teacher_dashboard(
    current_user: User = Depends(require_teacher_or_admin),
    db: Session = Depends(get_db)
):
    groups = db.query(Group).filter(Group.teacher_id == current_user.id).all()
    assignments = db.query(Assignment).filter(Assignment.creator_id == current_user.id).all()
    
    assignment_ids = [a.id for a in assignments]
    submissions = db.query(Submission).filter(Submission.assignment_id.in_(assignment_ids)).all() if assignment_ids else []
    
    total_students = db.query(user_groups.c.user_id).join(
        Group, Group.id == user_groups.c.group_id
    ).filter(Group.teacher_id == current_user.id).distinct().count()
    
    total_submissions = len(submissions)
    graded_count = sum(1 for s in submissions if s.status == SubmissionStatus.GRADED)
    pending_count = sum(1 for s in submissions if s.status == SubmissionStatus.SUBMITTED)
    late_count = sum(1 for s in submissions if s.status == SubmissionStatus.LATE)
    
    recent_submissions = db.query(Submission).join(
        Assignment, Submission.assignment_id == Assignment.id
    ).filter(Assignment.creator_id == current_user.id).order_by(
        Submission.submitted_at.desc()
    ).limit(10).all()
    
    recent_list = []
    for sub in recent_submissions:
        student = db.query(User).filter(User.id == sub.student_id).first()
        assignment = db.query(Assignment).filter(Assignment.id == sub.assignment_id).first()
        
        recent_list.append({
            "id": str(sub.id),
            "student_name": student.full_name if student else None,
            "assignment_title": assignment.title if assignment else None,
            "status": sub.status.value,
            "grade": sub.grade,
            "submitted_at": sub.submitted_at.isoformat() if sub.submitted_at else None
        })
    
    return {
        "total_groups": len(groups),
        "total_assignments": len(assignments),
        "total_students": total_students,
        "total_submissions": total_submissions,
        "graded": graded_count,
        "pending_review": pending_count,
        "late": late_count,
        "recent_submissions": recent_list
    }


@router.get("/export/csv")
async def export_csv(
    group_id: Optional[UUID] = Query(None),
    assignment_id: Optional[UUID] = Query(None),
    current_user: User = Depends(require_teacher_or_admin),
    db: Session = Depends(get_db)
):
    query = db.query(Submission).join(
        Assignment, Submission.assignment_id == Assignment.id
    ).filter(Assignment.creator_id == current_user.id)
    
    if group_id:
        query = query.filter(Assignment.group_id == group_id)
    if assignment_id:
        query = query.filter(Submission.assignment_id == assignment_id)
    
    submissions = query.all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "ID работы", "Студент", "Email", "Задание", "Группа",
        "Статус", "Оценка", "Авто-оценка", "Комментарий",
        "Начато", "Отправлено", "Проверено"
    ])
    
    for sub in submissions:
        student = db.query(User).filter(User.id == sub.student_id).first()
        assignment = db.query(Assignment).filter(Assignment.id == sub.assignment_id).first()
        group = db.query(Group).filter(Group.id == assignment.group_id).first() if assignment else None
        
        writer.writerow([
            str(sub.id),
            student.full_name if student else "",
            student.email if student else "",
            assignment.title if assignment else "",
            group.name if group else "",
            sub.status.value,
            sub.grade or "",
            sub.auto_grade or "",
            sub.teacher_comments or "",
            sub.started_at.isoformat() if sub.started_at else "",
            sub.submitted_at.isoformat() if sub.submitted_at else "",
            sub.graded_at.isoformat() if sub.graded_at else ""
        ])
    
    output.seek(0)
    
    filename = f"report_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.csv"
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.get("/export/excel")
async def export_excel(
    group_id: Optional[UUID] = Query(None),
    assignment_id: Optional[UUID] = Query(None),
    current_user: User = Depends(require_teacher_or_admin),
    db: Session = Depends(get_db)
):
    """Export to Excel format.
    
    TODO: Install openpyxl and implement proper Excel export.
    For now, returns CSV as a fallback.
    """
    return await export_csv(group_id, assignment_id, current_user, db)
