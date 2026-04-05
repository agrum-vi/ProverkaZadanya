import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { assignmentsApi, submissionsApi } from '../api';
import type { Assignment, Submission } from '../types';
import SubmissionCard from '../components/SubmissionCard';
import EmptyState from '../components/EmptyState';
import { useToast } from '../contexts/ToastContext';

export default function AssignmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'all' | 'graded' | 'ungraded'>('all');
  const { success } = useToast();

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    if (!id) return;
    try {
      const [assignmentRes, submissionsRes] = await Promise.all([
        assignmentsApi.getById(id),
        submissionsApi.getByAssignment(id),
      ]);
      setAssignment(assignmentRes.data.assignment);
      setSubmissions(submissionsRes.data.submissions);
    } catch {
      setError('Не удалось загрузить данные');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportCSV = useCallback(() => {
    if (!assignment || submissions.length === 0) return;

    // Group by student, take latest version
    const latestByStudent = new Map<string, Submission>();
    for (const sub of submissions) {
      const key = sub.studentSessionId;
      const existing = latestByStudent.get(key);
      if (!existing || sub.version > existing.version) {
        latestByStudent.set(key, sub);
      }
    }

    const headers = ['Ученик', 'Версия', 'Дата отправки', 'Оценка', 'Комментарий', 'Тест', 'Нарушения'];
    const rows = Array.from(latestByStudent.values()).map((sub) => [
      sub.studentSession?.studentName || 'Неизвестно',
      String(sub.version),
      new Date(sub.submittedAt).toLocaleString('ru-RU'),
      sub.grade || '—',
      sub.teacherComment || '—',
      sub.passed === true ? 'Пройден' : sub.passed === false ? 'Не пройден' : '—',
      String(sub._count?.cheatLogs || 0),
    ]);

    // BOM for Excel UTF-8 support
    const BOM = '\uFEFF';
    const csvContent = BOM + [headers, ...rows].map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const filename = `${assignment.title.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    success(`Экспорт: ${filename}`);
  }, [assignment, submissions, success]);

  const filteredSubmissions = submissions.filter((s) => {
    if (filter === 'graded') return s.grade !== null;
    if (filter === 'ungraded') return s.grade === null;
    return true;
  });

  const latestByStudent = new Map<string, Submission>();
  for (const sub of filteredSubmissions) {
    const key = sub.studentSessionId;
    const existing = latestByStudent.get(key);
    if (!existing || sub.version > existing.version) {
      latestByStudent.set(key, sub);
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="relative">
          <div className="w-12 h-12 rounded-full border-2 border-border-subtle" />
          <div className="absolute inset-0 w-12 h-12 rounded-full border-2 border-transparent border-t-peach animate-spin" />
        </div>
      </div>
    );
  }

  if (!assignment) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="text-center font-mono">
          <div className="text-sm mb-2" style={{ color: 'var(--error)' }}>Error: assignment not found</div>
          <Link to="/assignments" className="text-sm" style={{ color: 'var(--accent-primary)' }}>
            ← cd /assignments
          </Link>
        </div>
      </div>
    );
  }

  const gradedCount = submissions.filter(s => s.grade !== null).length;
  const ungradedCount = submissions.filter(s => s.grade === null).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 animate-fade-in">
      {/* IDE Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
          <Link
            to="/assignments"
            className="inline-flex items-center gap-1.5 text-sm font-mono group mb-2"
            style={{ color: 'var(--text-muted)' }}
          >
            <svg className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            cd ..
          </Link>
          <div className="flex items-center gap-2">
            <span style={{ color: 'var(--accent-primary)' }} className="font-mono text-sm">$</span>
            <h1 className="text-2xl font-bold tracking-tight font-heading" style={{ color: 'var(--text-primary)' }}>{assignment.title}</h1>
          </div>
          <p className="mt-1 text-sm font-mono" style={{ color: 'var(--text-muted)' }}># {assignment.description}</p>
        </div>

        <div className="flex items-center gap-2">
          {/* Filter tabs */}
          <div className="flex items-center gap-1 p-1 rounded-lg border font-mono text-xs" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
            {[
              { value: 'all' as const, label: 'all', count: submissions.length },
              { value: 'graded' as const, label: 'graded', count: gradedCount },
              { value: 'ungraded' as const, label: 'ungraded', count: ungradedCount },
            ].map((option) => (
              <button
                key={option.value}
                onClick={() => setFilter(option.value)}
                className="px-3 py-1.5 rounded-md transition-all duration-200"
                style={{
                  background: filter === option.value ? 'rgba(250,179,135,0.15)' : 'transparent',
                  color: filter === option.value ? 'var(--accent-primary)' : 'var(--text-muted)',
                }}
              >
                {option.label} ({option.count})
              </button>
            ))}
          </div>
          <button onClick={loadData} className="btn-ghost text-xs font-mono" title="Обновить">
            reload
          </button>
          <Link
            to={`/assignments/${assignment.id}/edit`}
            className="btn-ghost text-xs font-mono"
            title="Редактировать задание"
          >
            edit
          </Link>
          {submissions.length > 0 && (
            <button
              onClick={handleExportCSV}
              className="btn-ghost text-xs font-mono"
              title="Экспорт в CSV"
            >
              export_csv
            </button>
          )}
        </div>
      </div>

      {/* Assignment details as metadata */}
      <div className="flex items-center gap-3 mb-6 text-xs font-mono">
        <span style={{ color: 'var(--warning)', background: 'rgba(249,226,175,0.1)', padding: '2px 8px', borderRadius: '4px' }}>
          time: {assignment.timeLimitMin > 0 ? `${assignment.timeLimitMin}m` : '∞'}
        </span>
        {assignment.expectedOutput && (
          <span style={{ color: 'var(--success)', background: 'rgba(166,227,161,0.1)', padding: '2px 8px', borderRadius: '4px' }}>
            test: enabled
          </span>
        )}
        <span style={{ color: 'var(--text-muted)' }}>
          created: {new Date(assignment.createdAt).toLocaleDateString('ru-RU')}
        </span>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-lg mb-6 flex items-center gap-2 animate-slide-down font-mono text-sm" style={{ background: 'rgba(243,139,168,0.08)', border: '1px solid rgba(243,139,168,0.15)', color: 'var(--error)' }}>
          <span>[ERROR]</span> {error}
        </div>
      )}

      {/* Stats */}
      <div className="flex items-center gap-3 mb-6 text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
          <span style={{ color: 'var(--info)' }}>→</span> students: {latestByStudent.size}
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
          <span style={{ color: 'var(--text-secondary)' }}>→</span> submissions: {submissions.length}
        </div>
        {ungradedCount > 0 && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border" style={{ background: 'rgba(249,226,175,0.08)', borderColor: 'rgba(249,226,175,0.15)', color: 'var(--warning)' }}>
            <span>⚠</span> ungraded: {ungradedCount}
          </div>
        )}
      </div>

      {/* Submissions */}
      <div className="space-y-3">
        {latestByStudent.size === 0 ? (
          <EmptyState
            icon={<svg className="w-6 h-6" style={{ color: 'var(--accent-primary)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>}
            title="no submissions found"
            description="ученики ещё не отправили работы"
          />
        ) : (
          Array.from(latestByStudent.values()).map((submission, index) => (
            <div key={submission.id} style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'both' }}>
              <SubmissionCard submission={submission} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
