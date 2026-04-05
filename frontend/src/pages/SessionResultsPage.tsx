import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { sessionsApi, submissionsApi } from '../api';
import { useToast } from '../contexts/ToastContext';

interface AssignmentResult {
  assignmentId: string;
  assignmentTitle: string;
  hasSubmission: boolean;
  version: number | null;
  grade: string | null;
  passed: boolean | null;
  cheatLogs: number;
  submittedAt: string | null;
  submissionId: string | null;
}

interface StudentRow {
  studentId: string;
  studentName: string;
  joinedAt: string;
  submittedCount: number;
  gradedCount: number;
  totalCheatLogs: number;
  results: AssignmentResult[];
}

interface SessionResults {
  session: {
    id: string;
    slug: string;
    isActive: boolean;
    startsAt: string;
    endsAt: string | null;
  };
  assignments: { id: string; title: string }[];
  students: StudentRow[];
}

export default function SessionResultsPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<SessionResults | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [editingCell, setEditingCell] = useState<{ submissionId: string; value: string } | null>(null);
  const [savingCell, setSavingCell] = useState<string | null>(null);
  const { success, error: showError } = useToast();

  useEffect(() => {
    loadData();
  }, [id]);

  // Auto-refresh for active sessions
  useEffect(() => {
    if (!data?.session.isActive) return;
    const interval = setInterval(loadData, 10000);
    return () => clearInterval(interval);
  }, [data?.session.isActive, id]);

  const loadData = async () => {
    if (!id) return;
    try {
      const res = await sessionsApi.getResults(id);
      setData(res.data);
    } catch {
      showError('Не удалось загрузить результаты сессии');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGradeChange = async (submissionId: string, grade: string) => {
    setSavingCell(submissionId);
    try {
      await submissionsApi.grade(submissionId, { grade: grade || undefined });
      success('Оценка сохранена');
      await loadData();
    } catch {
      showError('Не удалось сохранить оценку');
    } finally {
      setSavingCell(null);
      setEditingCell(null);
    }
  };

  const renderGradeCell = (r: AssignmentResult) => {
    if (editingCell?.submissionId === r.submissionId) {
      return (
        <select
          autoFocus
          value={editingCell.value}
          onChange={(e) => setEditingCell({ submissionId: r.submissionId!, value: e.target.value })}
          onBlur={() => handleGradeChange(r.submissionId!, editingCell.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLSelectElement).blur();
            if (e.key === 'Escape') setEditingCell(null);
          }}
          className="text-[10px] font-bold rounded px-1 py-0.5 border"
          style={{ background: 'var(--bg-secondary)', color: 'var(--success)', borderColor: 'var(--accent-primary)' }}
        >
          <option value="">—</option>
          <option value="5">5</option>
          <option value="4">4</option>
          <option value="3">3</option>
          <option value="2">2</option>
        </select>
      );
    }
    if (savingCell === r.submissionId) {
      return <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>...</span>;
    }
    return (
      <button
        onClick={() => setEditingCell({ submissionId: r.submissionId!, value: r.grade || '' })}
        className="text-[10px] font-bold hover:underline cursor-pointer px-1 py-0.5 rounded transition-colors"
        style={{
          color: r.grade ? 'var(--success)' : 'var(--text-muted)',
          background: r.grade ? 'rgba(166,227,161,0.08)' : 'transparent',
        }}
        title="Нажмите для оценки"
      >
        {r.grade || 'оценить'}
      </button>
    );
  };

  const handleExportCSV = useCallback(() => {
    if (!data) return;

    const headers = [
      'Ученик',
      'Подключился',
      ...data.assignments.flatMap((a) => [
        `${a.title} — Версия`,
        `${a.title} — Статус`,
        `${a.title} — Оценка`,
        `${a.title} — Нарушения`,
      ]),
      'Всего сдано',
      'Всего нарушений',
    ];

    const rows = data.students.map((s) => {
      const assignmentCells = s.results.flatMap((r) => [
        r.hasSubmission ? String(r.version) : '—',
        r.hasSubmission
          ? r.passed === true
            ? '✓ Пройден'
            : r.passed === false
            ? '✗ Не пройден'
            : 'Сдан'
          : 'Не сдан',
        r.grade || '—',
        r.cheatLogs > 0 ? String(r.cheatLogs) : '—',
      ]);

      return [
        s.studentName,
        new Date(s.joinedAt).toLocaleString('ru-RU'),
        ...assignmentCells,
        String(s.submittedCount),
        String(s.totalCheatLogs),
      ];
    });

    const BOM = '\uFEFF';
    const csvContent =
      BOM +
      [headers, ...rows]
        .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const filename = `session_${data.session.slug}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    success(`Экспорт: ${filename}`);
  }, [data, success]);

  const formatRelative = (iso: string) => {
    const now = Date.now();
    const then = new Date(iso).getTime();
    const diffMs = now - then;
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'только что';
    if (diffMin < 60) return `${diffMin} мин назад`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} ч назад`;
    return `${Math.floor(diffHr / 24)} дн назад`;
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

  if (!data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="text-center font-mono">
          <div className="text-sm mb-2" style={{ color: 'var(--error)' }}>
            Error: results not found
          </div>
          <Link to="/sessions" className="text-sm" style={{ color: 'var(--accent-primary)' }}>
            ← cd /sessions
          </Link>
        </div>
      </div>
    );
  }

  const totalStudents = data.students.length;
  const totalSubmissions = data.students.reduce((sum, s) => sum + s.submittedCount, 0);
  const totalGraded = data.students.reduce((sum, s) => sum + s.gradedCount, 0);
  const totalCheats = data.students.reduce((sum, s) => sum + s.totalCheatLogs, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
          <Link
            to="/sessions"
            className="inline-flex items-center gap-1.5 text-sm font-mono group mb-2"
            style={{ color: 'var(--text-muted)' }}
          >
            <svg className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            cd ..
          </Link>
          <div className="flex items-center gap-2">
            <span style={{ color: data.session.isActive ? 'var(--success)' : 'var(--text-muted)' }} className="font-mono text-sm">$</span>
            <h1 className="text-2xl font-bold tracking-tight font-heading" style={{ color: 'var(--text-primary)' }}>
              Результаты: /{data.session.slug}
            </h1>
            <span
              className="text-[10px] font-mono px-2 py-0.5 rounded"
              style={
                data.session.isActive
                  ? { background: 'rgba(166,227,161,0.1)', color: 'var(--success)' }
                  : { background: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)' }
              }
            >
              {data.session.isActive ? 'active' : 'closed'}
            </span>
          </div>
          <p className="text-sm font-mono mt-1" style={{ color: 'var(--text-muted)' }}>
            # {data.session.isActive ? 'сессия активна' : `завершена ${new Date(data.session.endsAt!).toLocaleString('ru-RU')}`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadData}
            className="btn-ghost text-xs font-mono"
          >
            reload
          </button>
          <button
            onClick={handleExportCSV}
            className="btn-ghost text-xs font-mono"
          >
            export_csv
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Учеников', value: totalStudents, color: 'var(--accent-primary)', icon: '👥' },
          { label: 'Отправлено', value: totalSubmissions, color: 'var(--text-primary)', icon: '📝' },
          { label: 'Оценено', value: totalGraded, color: 'var(--success)', icon: '✅' },
          { label: 'Нарушений', value: totalCheats, color: totalCheats > 0 ? 'var(--error)' : 'var(--text-muted)', icon: '⚠️' },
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

      {/* Assignment tabs */}
      {data.assignments.length > 1 && (
        <div className="flex items-center gap-2 mb-4 overflow-x-auto pb-2">
          <span className="text-xs font-mono whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
            Задания:
          </span>
          {data.assignments.map((a, i) => (
            <span
              key={a.id}
              className="text-xs font-mono px-2 py-1 rounded whitespace-nowrap"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}
            >
              {i + 1}. {a.title}
            </span>
          ))}
        </div>
      )}

      {/* Results table */}
      {data.students.length === 0 ? (
        <div className="rounded-lg p-8 text-center font-mono" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
          <div className="text-sm mb-2" style={{ color: 'var(--text-muted)' }}>
            Пока нет учеников
          </div>
          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
            # отправьте ссылку ученикам: {window.location.origin}/join/{data.session.slug}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border overflow-hidden" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
          {/* Desktop table */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-secondary)' }}>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider sticky left-0 z-10" style={{ color: 'var(--text-muted)', background: 'var(--bg-secondary)' }}>
                    Ученик
                  </th>
                  {data.assignments.map((a) => (
                    <th key={a.id} className="px-3 py-3 text-center text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                      {a.title}
                    </th>
                  ))}
                  <th className="px-3 py-3 text-center text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Сдано
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    ⚠️
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Подключился
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.students.map((student) => (
                  <tr
                    key={student.studentId}
                    className="transition-colors"
                    style={{ borderBottom: '1px solid var(--border-subtle)' }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                  >
                    {/* Student name */}
                    <td className="px-4 py-3 sticky left-0 z-10" style={{ background: 'var(--bg-surface)' }}>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold flex-shrink-0"
                          style={{ background: 'var(--accent-primary)', color: 'var(--bg-primary)' }}
                        >
                          {student.studentName.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium text-sm truncate max-w-[150px]" style={{ color: 'var(--text-primary)' }}>
                          {student.studentName}
                        </span>
                      </div>
                    </td>

                    {/* Assignment cells */}
                    {student.results.map((r) => (
                      <td key={r.assignmentId} className="px-3 py-3 text-center">
                        {r.hasSubmission ? (
                          <div className="inline-flex flex-col items-center gap-0.5">
                            <Link
                              to={`/submissions/${r.submissionId}`}
                              className="inline-flex items-center gap-1 group"
                            >
                              <span className={`w-2 h-2 rounded-full ${
                                r.passed === true ? 'bg-success' : r.passed === false ? 'bg-error' : 'bg-muted'
                              }`} />
                              <span className="text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>
                                v{r.version}
                              </span>
                            </Link>
                            {r.submissionId && renderGradeCell(r)}
                            {r.cheatLogs > 0 && (
                              <span className="text-[10px]" style={{ color: 'var(--warning)' }}>
                                ⚠{r.cheatLogs}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs" style={{ color: 'var(--text-muted)', opacity: 0.4 }}>—</span>
                        )}
                      </td>
                    ))}

                    {/* Submitted count */}
                    <td className="px-3 py-3 text-center">
                      <span className="text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>
                        {student.submittedCount}/{data.assignments.length}
                      </span>
                    </td>

                    {/* Cheat logs */}
                    <td className="px-3 py-3 text-center">
                      {student.totalCheatLogs > 0 ? (
                        <Link
                          to="/cheat-logs"
                          className="text-xs font-mono px-2 py-0.5 rounded"
                          style={{ background: 'rgba(249,226,175,0.1)', color: 'var(--warning)' }}
                        >
                          {student.totalCheatLogs}
                        </Link>
                      ) : (
                        <span className="text-xs" style={{ color: 'var(--text-muted)', opacity: 0.4 }}>—</span>
                      )}
                    </td>

                    {/* Joined at */}
                    <td className="px-3 py-3 text-center">
                      <span className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>
                        {formatRelative(student.joinedAt)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="lg:hidden divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {data.students.map((student) => (
              <div key={student.studentId} className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-8 h-8 rounded-md flex items-center justify-center text-sm font-bold"
                      style={{ background: 'var(--accent-primary)', color: 'var(--bg-primary)' }}
                    >
                      {student.studentName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>
                        {student.studentName}
                      </div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {student.submittedCount}/{data.assignments.length} сдано · {formatRelative(student.joinedAt)}
                      </div>
                    </div>
                  </div>
                  {student.totalCheatLogs > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded" style={{ background: 'rgba(249,226,175,0.1)', color: 'var(--warning)' }}>
                      ⚠ {student.totalCheatLogs}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {student.results.map((r) => (
                    <div
                      key={r.assignmentId}
                      className="rounded-lg p-2 text-xs"
                      style={{
                        background: r.hasSubmission ? 'var(--bg-elevated)' : 'var(--bg-secondary)',
                        border: `1px solid ${r.hasSubmission ? 'var(--border-subtle)' : 'transparent'}`,
                      }}
                    >
                      <div className="font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
                        {r.assignmentTitle}
                      </div>
                      {r.hasSubmission ? (
                        <Link to={`/submissions/${r.submissionId}`} className="flex items-center gap-1 mt-1" style={{ color: 'var(--accent-primary)' }}>
                          <span className={`w-1.5 h-1.5 rounded-full ${r.passed === true ? 'bg-success' : r.passed === false ? 'bg-error' : 'bg-muted'}`} />
                          v{r.version}
                          {r.grade && <span className="font-bold" style={{ color: 'var(--success)' }}>{r.grade}</span>}
                          {r.cheatLogs > 0 && <span style={{ color: 'var(--warning)' }}>⚠{r.cheatLogs}</span>}
                        </Link>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', opacity: 0.4 }}>Не сдано</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="px-4 py-3 text-xs font-mono" style={{ color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)' }}>
            {data.students.length} учеников · {data.assignments.length} заданий · {totalSubmissions} отправок
          </div>
        </div>
      )}
    </div>
  );
}
