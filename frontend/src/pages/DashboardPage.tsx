import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { assignmentsApi, sessionsApi } from '../api';
import type { Assignment, Session } from '../types';
import { useToast } from '../contexts/ToastContext';
import Onboarding from '../components/Onboarding';

export default function DashboardPage() {
  const [recentAssignments, setRecentAssignments] = useState<Assignment[]>([]);
  const [activeSessions, setActiveSessions] = useState<Session[]>([]);
  const [totalSubmissions, setTotalSubmissions] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const { success, error: showError } = useToast();

  useEffect(() => {
    loadData();
    const dismissed = localStorage.getItem('onboardingDismissed');
    if (!dismissed) {
      setShowOnboarding(true);
    }
  }, []);

  const loadData = async () => {
    try {
      const [assignmentsRes, sessionsRes] = await Promise.all([
        assignmentsApi.getAll(),
        sessionsApi.getAll(),
      ]);

      const assignments = assignmentsRes.data.assignments;
      const sessions = sessionsRes.data.sessions;

      const sorted = [...assignments]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5);
      setRecentAssignments(sorted);

      setActiveSessions(sessions.filter((s: Session) => s.isActive).slice(0, 5));

      const total = assignments.reduce((sum: number, a: Assignment) => sum + (a._count?.submissions || 0), 0);
      setTotalSubmissions(total);
    } catch {
      setError('Не удалось загрузить данные');
      showError('Не удалось загрузить данные');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyLink = async (slug: string) => {
    const link = `${window.location.origin}/join/${slug}`;
    await navigator.clipboard.writeText(link);
    success('Ссылка скопирована');
  };

  const handleCloseSession = async (id: string) => {
    if (!confirm('Завершить сессию? Ученики больше не смогут отправлять решения.')) return;
    try {
      await sessionsApi.close(id);
      success('Сессия завершена');
      setActiveSessions((prev) => prev.filter((s) => s.id !== id));
    } catch {
      showError('Не удалось завершить сессию');
    }
  };

  const handleOnboardingComplete = () => {
    setShowOnboarding(false);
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
      {showOnboarding && <Onboarding onComplete={handleOnboardingComplete} />}

      {/* IDE-style Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <span style={{ color: 'var(--accent-primary)' }} className="font-mono text-sm">$</span>
          <h1 className="text-2xl font-bold tracking-tight font-heading" style={{ color: 'var(--text-primary)' }}>Панель управления</h1>
        </div>
        <p className="text-sm font-mono" style={{ color: 'var(--text-muted)' }}>
          # управляйте заданиями и сессиями
        </p>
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

      {/* Stats as terminal output */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        <div
          className="rounded-lg p-4 font-mono text-sm"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2">
            <span style={{ color: 'var(--accent-primary)' }}>→</span>
            <span style={{ color: 'var(--text-muted)' }}>assignments:</span>
            <span className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>{recentAssignments.length}</span>
          </div>
        </div>
        <div
          className="rounded-lg p-4 font-mono text-sm"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2">
            <span style={{ color: 'var(--success)' }}>→</span>
            <span style={{ color: 'var(--text-muted)' }}>active_sessions:</span>
            <span className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>{activeSessions.length}</span>
          </div>
        </div>
        <div
          className="rounded-lg p-4 font-mono text-sm"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2">
            <span style={{ color: 'var(--warning)' }}>→</span>
            <span style={{ color: 'var(--text-muted)' }}>submissions:</span>
            <span className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>{totalSubmissions}</span>
          </div>
        </div>
      </div>

      {/* Quick Actions as commands */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
        <Link
          to="/assignments/new"
          className="rounded-lg p-4 flex items-center gap-4 transition-all duration-200 hover:-translate-y-0.5 group"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >
          <div
            className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center font-mono text-xs font-bold transition-transform group-hover:scale-110"
            style={{ background: 'rgba(250, 179, 135, 0.12)', color: 'var(--accent-primary)' }}
          >
            +
          </div>
          <div>
            <div className="font-mono text-sm" style={{ color: 'var(--accent-primary)' }}>
              new_assignment()
            </div>
            <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              # создать новое задание
            </div>
          </div>
        </Link>
        <Link
          to="/sessions/new"
          className="rounded-lg p-4 flex items-center gap-4 transition-all duration-200 hover:-translate-y-0.5 group"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >
          <div
            className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center font-mono text-xs font-bold transition-transform group-hover:scale-110"
            style={{ background: 'rgba(166, 227, 161, 0.12)', color: 'var(--success)' }}
          >
            ▶
          </div>
          <div>
            <div className="font-mono text-sm" style={{ color: 'var(--success)' }}>
              start_session()
            </div>
            <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              # запустить сессию
            </div>
          </div>
        </Link>
      </div>

      {/* Recent Assignments as file tree */}
      {recentAssignments.length > 0 && (
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-mono font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              📂 задания/
            </h2>
            <Link to="/assignments" className="text-xs font-mono transition-colors" style={{ color: 'var(--accent-primary)' }}>
              ls -la →
            </Link>
          </div>
          <div
            className="rounded-lg overflow-hidden"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
          >
            {recentAssignments.map((a, index) => (
              <Link
                key={a.id}
                to={`/assignments/${a.id}`}
                className="flex items-center justify-between px-4 py-2.5 transition-colors animate-fade-in-up"
                style={{
                  animationDelay: `${index * 50}ms`,
                  animationFillMode: 'both',
                  borderBottom: index < recentAssignments.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)'; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <svg className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--accent-primary)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                  </svg>
                  <span className="font-mono text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                    {a.title.toLowerCase().replace(/\s+/g, '_')}.py
                  </span>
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
                  <span className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>
                    {new Date(a.createdAt).toLocaleDateString('ru-RU')}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Active Sessions as running processes */}
      {activeSessions.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-mono font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              ⚡ процессы/
            </h2>
          </div>
          <div
            className="rounded-lg overflow-hidden"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
          >
            {activeSessions.map((s, index) => (
              <div
                key={s.id}
                className="flex items-center justify-between px-4 py-2.5 animate-fade-in-up"
                style={{
                  animationDelay: `${index * 50}ms`,
                  animationFillMode: 'both',
                  borderBottom: index < activeSessions.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-2 h-2 rounded-full flex-shrink-0 bg-success animate-pulse" />
                  <span className="font-mono text-sm" style={{ color: 'var(--text-primary)' }}>
                    PID:{s.id.slice(0, 8)} /{s.slug}
                  </span>
                  <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                    [{s.assignmentCount} заданий · {s.studentCount || 0} учеников]
                  </span>
                </div>
                <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                  <Link
                    to={`/sessions/${s.id}/results`}
                    className="text-xs font-mono px-3 py-1.5 rounded transition-colors"
                    style={{ background: 'rgba(166,227,161,0.1)', color: 'var(--success)' }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(166,227,161,0.2)'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(166,227,161,0.1)'; }}
                  >
                    results
                  </Link>
                  <button
                    onClick={() => handleCopyLink(s.slug)}
                    className="text-xs font-mono px-3 py-1.5 rounded transition-colors"
                    style={{ background: 'rgba(250,179,135,0.1)', color: 'var(--accent-primary)' }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(250,179,135,0.2)'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(250,179,135,0.1)'; }}
                  >
                    copy_link
                  </button>
                  <button
                    onClick={() => handleCloseSession(s.id)}
                    className="text-xs font-mono px-3 py-1.5 rounded transition-colors"
                    style={{ background: 'rgba(243,139,168,0.1)', color: 'var(--error)' }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(243,139,168,0.2)'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(243,139,168,0.1)'; }}
                  >
                    kill
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state as terminal error */}
      {recentAssignments.length === 0 && activeSessions.length === 0 && (
        <div
          className="rounded-lg p-8 text-center font-mono"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >
          <div className="text-sm mb-2" style={{ color: 'var(--error)' }}>
            Error: no assignments found
          </div>
          <div className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            # создайте первое задание и начните сессию
          </div>
          <Link to="/assignments/new" className="btn-primary text-sm">
            new_assignment()
          </Link>
        </div>
      )}
    </div>
  );
}
