import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { assignmentsApi, sessionsApi } from '../api';
import type { Assignment } from '../types';
import { useToast } from '../contexts/ToastContext';
import EmptyState from '../components/EmptyState';

export default function AssignmentsPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [activeSessions, setActiveSessions] = useState<Array<{ id: string; isActive: boolean }>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const { success, error: showError } = useToast();

  useEffect(() => {
    loadAssignments();
  }, []);

  const loadAssignments = async () => {
    try {
      const [assignmentsRes, sessionsRes] = await Promise.all([
        assignmentsApi.getAll(),
        sessionsApi.getAll(),
      ]);
      setAssignments(assignmentsRes.data.assignments);
      setActiveSessions(sessionsRes.data.sessions.filter((s: { isActive: boolean }) => s.isActive));
    } catch {
      setError('Не удалось загрузить задания');
      showError('Не удалось загрузить список заданий');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    const hasSubmissions = assignments.find(a => a.id === id)?._count?.submissions || 0;
    const hasActiveSessions = activeSessions.some(s => s.isActive);

    if (hasSubmissions > 0 || hasActiveSessions) {
      if (!confirm(`У этого задания есть активные сессии. Ученики не смогут отправлять решения. Удалить задание «${title}»?`)) return;
    } else {
      if (!confirm(`Удалить задание «${title}»? Все связанные сессии и работы будут удалены.`)) return;
    }

    try {
      await assignmentsApi.delete(id);
      setAssignments((prev) => prev.filter((a) => a.id !== id));
      success(`«${title}» удалено`);
    } catch {
      showError('Не удалось удалить задание');
    }
  };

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 animate-fade-in">
      {/* IDE Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span style={{ color: 'var(--accent-primary)' }} className="font-mono text-sm">$</span>
            <h1 className="text-2xl font-bold tracking-tight font-heading" style={{ color: 'var(--text-primary)' }}>Задания</h1>
          </div>
          <p className="text-sm font-mono" style={{ color: 'var(--text-muted)' }}># управляйте заданиями и создавайте новые</p>
        </div>
        <Link to="/assignments/new" className="btn-primary text-sm">
          + new_assignment()
        </Link>
      </div>

      {error && (
        <div
          className="px-4 py-3 rounded-lg mb-6 flex items-center gap-2 animate-slide-down font-mono text-sm"
          style={{
            background: 'rgba(243, 139, 168, 0.08)',
            border: '1px solid rgba(243, 139, 168, 0.15)',
            color: 'var(--error)',
          }}
          role="alert"
        >
          <span>[ERROR]</span>
          {error}
        </div>
      )}

      {/* Assignments as file tree */}
      {assignments.length === 0 ? (
        <EmptyState
          icon={
            <svg className="w-6 h-6" style={{ color: 'var(--accent-primary)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          }
          title="no assignments found"
          description="создайте первое задание, чтобы начать работу"
          actionLabel="new_assignment()"
          onAction={() => window.location.href = '/assignments/new'}
        />
      ) : (
        <div
          className="rounded-lg overflow-hidden"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >
          {/* Directory header */}
          <div className="px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-secondary)' }}>
            📂 assignments/ — {assignments.length} files
          </div>

          {assignments.map((a, index) => (
            <div
              key={a.id}
              className="group flex items-start justify-between px-4 py-3 animate-fade-in-up transition-colors"
              style={{
                animationDelay: `${index * 50}ms`,
                animationFillMode: 'both',
                borderBottom: index < assignments.length - 1 ? '1px solid var(--border-subtle)' : 'none',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
            >
              <div className="flex-1 min-w-0">
                <Link
                  to={`/assignments/${a.id}`}
                  className="font-mono text-sm transition-colors"
                  style={{ color: 'var(--text-primary)' }}
                  onMouseEnter={(e) => { (e.target as HTMLElement).style.color = 'var(--accent-primary)'; }}
                  onMouseLeave={(e) => { (e.target as HTMLElement).style.color = 'var(--text-primary)'; }}
                >
                  {a.title.toLowerCase().replace(/\s+/g, '_')}.py
                </Link>
                <p className="text-xs mt-0.5 line-clamp-1" style={{ color: 'var(--text-muted)' }}>
                  {a.description}
                </p>
              </div>
              <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                {a.timeLimitMin > 0 && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded" style={{ background: 'rgba(249,226,175,0.1)', color: 'var(--warning)' }}>
                    {a.timeLimitMin}m
                  </span>
                )}
                {a.expectedOutput && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded" style={{ background: 'rgba(166,227,161,0.1)', color: 'var(--success)' }}>
                    test
                  </span>
                )}
                <Link
                  to={`/assignments/${a.id}`}
                  className="text-xs font-mono px-2 py-1 rounded transition-colors"
                  style={{ color: 'var(--accent-primary)' }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(250,179,135,0.1)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                >
                  view
                </Link>
                <Link
                  to={`/assignments/${a.id}/edit`}
                  className="text-xs font-mono px-2 py-1 rounded transition-colors opacity-0 group-hover:opacity-100"
                  style={{ color: 'var(--warning)' }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(249,226,175,0.1)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                  aria-label={`Редактировать задание ${a.title}`}
                  title="Редактировать задание"
                >
                  edit
                </Link>
                <button
                  onClick={() => handleDelete(a.id, a.title)}
                  className="text-xs font-mono px-2 py-1 rounded transition-colors opacity-0 group-hover:opacity-100"
                  style={{ color: 'var(--error)' }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(243,139,168,0.1)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                  aria-label={`Удалить задание ${a.title}`}
                  title="Удалить задание"
                >
                  rm
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
