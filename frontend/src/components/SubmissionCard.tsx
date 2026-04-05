import { Link } from 'react-router-dom';
import type { Submission } from '../types';
import CheatFlag from './CheatFlag';

interface SubmissionCardProps {
  submission: Submission;
  showCheatDetails?: boolean;
}

export default function SubmissionCard({
  submission,
  showCheatDetails: _showCheatDetails = false,
}: SubmissionCardProps) {
  const cheatCount = submission._count?.cheatLogs || 0;

  const gradeColor = (grade: string | null) => {
    if (!grade) return 'badge-info';
    if (grade === '5') return 'badge-success';
    if (grade === '4') return 'badge-info';
    if (grade === '3') return 'badge-warning';
    return 'badge-error';
  };

  return (
    <div className="card group animate-fade-in-up">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 font-bold text-sm"
            style={{
              background: 'var(--bg-elevated)',
              color: 'var(--accent-primary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {submission.studentSession?.studentName?.charAt(0)?.toUpperCase() || '?'}
          </div>
          <div>
            <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              {submission.studentSession?.studentName || 'Unknown'}
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Версия {submission.version} &middot;{' '}
              {new Date(submission.submittedAt).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {submission.passed !== null && submission.passed !== undefined && (
            <span
              className={`px-2 py-0.5 rounded text-xs font-medium ${
                submission.passed ? 'badge-success' : 'badge-error'
              }`}
            >
              {submission.passed ? '✓ Тест пройден' : '✗ Тест не пройден'}
            </span>
          )}
          {submission.grade && (
            <span className={`badge ${gradeColor(submission.grade)}`}>
              Оценка: {submission.grade}
            </span>
          )}
          <CheatFlag count={cheatCount} />
        </div>
      </div>

      <div
        className="rounded-lg p-4 mb-4 border font-mono text-sm overflow-x-auto max-h-32"
        style={{
          background: 'var(--bg-secondary)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-secondary)',
        }}
      >
        <pre className="line-clamp-4">
          {submission.code.substring(0, 300)}
          {submission.code.length > 300 ? '...' : ''}
        </pre>
      </div>

      {submission.output && (
        <div
          className="rounded-lg p-3 mb-4 border"
          style={{
            background: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Вывод:</p>
          <pre className="text-xs font-mono whitespace-pre-wrap max-h-20 overflow-y-auto" style={{ color: 'var(--text-secondary)' }}>
            {submission.output}
          </pre>
        </div>
      )}

      {submission.teacherComment && (
        <div
          className="rounded-lg p-3 mb-4 border"
          style={{
            background: 'rgba(137, 220, 235, 0.08)',
            borderColor: 'rgba(137, 220, 235, 0.15)',
          }}
        >
          <p className="text-sm" style={{ color: 'var(--info)' }}>
            <span className="font-semibold">Комментарий:</span>{' '}
            {submission.teacherComment}
          </p>
        </div>
      )}

      <div className="flex items-center justify-end">
        <Link
          to={`/submissions/${submission.id}`}
          className="text-sm font-medium inline-flex items-center gap-1 transition-colors group/link"
          style={{ color: 'var(--accent-primary)' }}
        >
          Подробнее
          <svg className="w-4 h-4 transition-transform group-hover/link:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </Link>
      </div>
    </div>
  );
}
