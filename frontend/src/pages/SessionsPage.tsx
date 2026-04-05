import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { sessionsApi } from '../api';
import { useToast } from '../contexts/ToastContext';

interface SessionRow {
  id: string;
  slug: string;
  isActive: boolean;
  startsAt: string;
  endsAt: string | null;
  createdAt: string;
  assignmentCount: number;
  studentCount: number;
}

export default function SessionsPage() {
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'closed'>('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchSlug, setSearchSlug] = useState('');
  const { success, error: showError } = useToast();

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      const res = await sessionsApi.getAll();
      setSessions(res.data.sessions);
    } catch {
      setError('Не удалось загрузить сессии');
      showError('Не удалось загрузить сессии');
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
      setSessions((prev) =>
        prev.map((s) => (s.id === id ? { ...s, isActive: false, endsAt: new Date().toISOString() } : s))
      );
    } catch {
      showError('Не удалось завершить сессию');
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchSlug(searchInput);
  };

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      if (statusFilter === 'active' && !s.isActive) return false;
      if (statusFilter === 'closed' && s.isActive) return false;
      if (searchSlug && !s.slug.toLowerCase().includes(searchSlug.toLowerCase())) return false;
      return true;
    });
  }, [sessions, statusFilter, searchSlug]);

  const stats = useMemo(() => {
    const active = sessions.filter((s) => s.isActive).length;
    const closed = sessions.filter((s) => !s.isActive).length;
    const totalStudents = sessions.reduce((sum, s) => sum + s.studentCount, 0);
    return { total: sessions.length, active, closed, totalStudents };
  }, [sessions]);

  const formatRelative = (iso: string) => {
    const now = Date.now();
    const then = new Date(iso).getTime();
    const diffMs = now - then;
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'только что';
    if (diffMin < 60) return `${diffMin} мин назад`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} ч назад`;
    const diffDay = Math.floor(diffHr / 24);
    return `${diffDay} дн назад`;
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span style={{ color: 'var(--success)' }} className="font-mono text-sm">$</span>
            <h1 className="text-2xl font-bold tracking-tight font-heading" style={{ color: 'var(--text-primary)' }}>
              Сессии
            </h1>
          </div>
          <p className="text-sm font-mono" style={{ color: 'var(--text-muted)' }}>
            # история и управление сессиями
          </p>
        </div>
        <Link to="/sessions/new" className="btn-primary text-sm">
          ▶ start_session()
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Всего', value: stats.total, color: 'var(--text-primary)', icon: '📊' },
          { label: 'Активных', value: stats.active, color: 'var(--success)', icon: '🟢' },
          { label: 'Завершённых', value: stats.closed, color: 'var(--text-muted)', icon: '⚫' },
          { label: 'Учеников', value: stats.totalStudents, color: 'var(--accent-primary)', icon: '👥' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl p-4 border font-mono text-sm"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="text-2xl mb-1">{stat.icon}</div>
            <div className="text-2xl font-bold" style={{ color: stat.color }}>{stat.value}</div>
            <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div
        className="rounded-xl p-4 mb-6 border flex flex-col sm:flex-row gap-3"
        style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Статус:</label>
          <div className="flex items-center gap-1 p-1 rounded-lg border text-xs font-mono" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-subtle)' }}>
            {[
              { value: 'all' as const, label: 'all' },
              { value: 'active' as const, label: 'active' },
              { value: 'closed' as const, label: 'closed' },
            ].map((opt) => (
              <button
                key={opt.value}
                onClick={() => setStatusFilter(opt.value)}
                className="px-3 py-1.5 rounded-md transition-all duration-200"
                style={{
                  background: statusFilter === opt.value ? 'rgba(250,179,135,0.15)' : 'transparent',
                  color: statusFilter === opt.value ? 'var(--accent-primary)' : 'var(--text-muted)',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2 flex-1">
          <label className="text-xs font-medium whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
            Slug:
          </label>
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Поиск по slug..."
            className="flex-1 rounded-lg px-3 py-1.5 text-sm border font-mono"
            style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', borderColor: 'var(--border-subtle)' }}
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg text-xs font-medium"
            style={{ background: 'var(--accent-primary)', color: 'var(--bg-primary)' }}
          >
            Найти
          </button>
          {searchSlug && (
            <button
              onClick={() => { setSearchSlug(''); setSearchInput(''); }}
              className="px-2 py-1.5 rounded-lg text-xs"
              style={{ color: 'var(--text-muted)' }}
            >
              ✕
            </button>
          )}
        </form>

        <button
          onClick={loadSessions}
          className="px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors"
          style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', borderColor: 'var(--border-subtle)' }}
        >
          reload
        </button>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-lg mb-6 flex items-center gap-2 font-mono text-sm" style={{ background: 'rgba(243,139,168,0.08)', border: '1px solid rgba(243,139,168,0.15)', color: 'var(--error)' }}>
          <span>[ERROR]</span> {error}
        </div>
      )}

      {/* Session list */}
      {filteredSessions.length === 0 ? (
        <div className="rounded-lg p-8 text-center font-mono" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
          <div className="text-sm mb-2" style={{ color: sessions.length === 0 ? 'var(--error)' : 'var(--text-muted)' }}>
            {sessions.length === 0 ? 'Error: no sessions found' : 'Нет сессий по фильтру'}
          </div>
          <div className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            {sessions.length === 0 ? '# создайте первую сессию' : '# попробуйте изменить фильтры'}
          </div>
          {sessions.length === 0 && (
            <Link to="/sessions/new" className="btn-primary text-sm">▶ start_session()</Link>
          )}
        </div>
      ) : (
        <div className="rounded-lg overflow-hidden" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
          {/* Header */}
          <div className="px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-secondary)' }}>
            ⚡ sessions/ — {filteredSessions.length} entries
          </div>

          {filteredSessions.map((s, index) => (
            <div
              key={s.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3 transition-colors animate-fade-in-up"
              style={{
                animationDelay: `${index * 30}ms`,
                animationFillMode: 'both',
                borderBottom: index < filteredSessions.length - 1 ? '1px solid var(--border-subtle)' : 'none',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                {/* Status dot */}
                <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${s.isActive ? 'bg-success animate-pulse' : 'bg-muted'}`} />

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                      /{s.slug}
                    </span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded flex-shrink-0 ${s.isActive ? '' : ''}`} style={s.isActive ? { background: 'rgba(166,227,161,0.1)', color: 'var(--success)' } : { background: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)' }}>
                      {s.isActive ? 'active' : 'closed'}
                    </span>
                  </div>
                  <div className="text-xs mt-0.5 font-mono" style={{ color: 'var(--text-muted)' }}>
                    {s.assignmentCount} заданий · {s.studentCount} учеников · {formatRelative(s.startsAt)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 mt-2 sm:mt-0 flex-shrink-0">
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
                {s.isActive && (
                  <button
                    onClick={() => handleCloseSession(s.id)}
                    className="text-xs font-mono px-3 py-1.5 rounded transition-colors"
                    style={{ background: 'rgba(243,139,168,0.1)', color: 'var(--error)' }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(243,139,168,0.2)'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(243,139,168,0.1)'; }}
                  >
                    kill
                  </button>
                )}
              </div>
            </div>
          ))}

          {/* Footer */}
          <div className="px-4 py-2 text-xs font-mono" style={{ color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)' }}>
            Показано {filteredSessions.length} из {sessions.length} сессий
          </div>
        </div>
      )}
    </div>
  );
}
