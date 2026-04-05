import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { cheatLogsApi } from '../api';
import type { CheatLogWithDetails } from '../types';

export default function CheatLogsPage() {
  const [logs, setLogs] = useState<CheatLogWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [eventTypeFilter, setEventTypeFilter] = useState<string>('all');
  const [studentNameFilter, setStudentNameFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await cheatLogsApi.getAll();
      setLogs(res.data.logs);
    } catch {
      setError('Не удалось загрузить логи');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setStudentNameFilter(searchInput);
  };

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (eventTypeFilter !== 'all' && log.eventType !== eventTypeFilter) return false;
      if (studentNameFilter && !log.studentName.toLowerCase().includes(studentNameFilter.toLowerCase())) return false;
      return true;
    });
  }, [logs, eventTypeFilter, studentNameFilter]);

  const stats = useMemo(() => {
    const tabSwitches = logs.filter((l) => l.eventType === 'tab_switch').length;
    const pastes = logs.filter((l) => l.eventType === 'paste').length;
    const uniqueStudents = new Set(logs.map((l) => l.studentName)).size;
    return { total: logs.length, tabSwitches, pastes, uniqueStudents };
  }, [logs]);

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold font-heading" style={{ color: 'var(--text-primary)' }}>
            Подозрительные действия
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            Переключение вкладок и вставка кода учениками
          </p>
        </div>
        <button
          onClick={fetchLogs}
          className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2 border"
          style={{
            background: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Обновить
        </button>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Всего событий', value: stats.total, color: 'var(--text-primary)', icon: '📊' },
          { label: 'Переключений вкладок', value: stats.tabSwitches, color: 'var(--warning)', icon: '🔄' },
          { label: 'Вставок кода', value: stats.pastes, color: 'var(--error)', icon: '📋' },
          { label: 'Учеников', value: stats.uniqueStudents, color: 'var(--accent-primary)', icon: '👤' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl p-4 border"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="text-2xl mb-1">{stat.icon}</div>
            <div className="text-2xl font-bold font-mono" style={{ color: stat.color }}>
              {stat.value}
            </div>
            <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              {stat.label}
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div
        className="rounded-xl p-4 mb-6 border flex flex-col sm:flex-row gap-3"
        style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        {/* Event type filter */}
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Тип:
          </label>
          <select
            value={eventTypeFilter}
            onChange={(e) => setEventTypeFilter(e.target.value)}
            className="rounded-lg px-3 py-1.5 text-sm border"
            style={{
              background: 'var(--bg-secondary)',
              color: 'var(--text-primary)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <option value="all">Все</option>
            <option value="tab_switch">Переключение вкладок</option>
            <option value="paste">Вставка кода</option>
          </select>
        </div>

        {/* Student name search */}
        <form onSubmit={handleSearch} className="flex items-center gap-2 flex-1">
          <label className="text-xs font-medium whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
            Ученик:
          </label>
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Поиск по имени..."
            className="flex-1 rounded-lg px-3 py-1.5 text-sm border"
            style={{
              background: 'var(--bg-secondary)',
              color: 'var(--text-primary)',
              borderColor: 'var(--border-subtle)',
            }}
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg text-xs font-medium"
            style={{ background: 'var(--accent-primary)', color: 'var(--bg-primary)' }}
          >
            Найти
          </button>
          {studentNameFilter && (
            <button
              onClick={() => { setStudentNameFilter(''); setSearchInput(''); }}
              className="px-2 py-1.5 rounded-lg text-xs"
              style={{ color: 'var(--text-muted)' }}
            >
              ✕
            </button>
          )}
        </form>
      </div>

      {/* Loading / Error / Empty */}
      {isLoading && (
        <div className="flex items-center justify-center py-16">
          <div className="relative">
            <div className="w-10 h-10 rounded-full border-2 border-border-subtle" />
            <div className="absolute inset-0 w-10 h-10 rounded-full border-2 border-transparent border-t-peach animate-spin" />
          </div>
        </div>
      )}

      {error && !isLoading && (
        <div
          className="px-4 py-3 rounded-lg text-sm mb-4"
          style={{
            background: 'rgba(243, 139, 168, 0.08)',
            border: '1px solid rgba(243, 139, 168, 0.15)',
            color: 'var(--error)',
          }}
        >
          {error}
        </div>
      )}

      {!isLoading && !error && filteredLogs.length === 0 && (
        <div className="text-center py-16">
          <div className="text-4xl mb-3">🛡️</div>
          <h3 className="text-lg font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
            {logs.length === 0 ? 'Нарушений нет' : 'Ничего не найдено'}
          </h3>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {logs.length === 0
              ? 'Ученики пока не переключали вкладки и не вставляли код'
              : 'Попробуйте изменить фильтры'}
          </p>
        </div>
      )}

      {/* Table */}
      {!isLoading && filteredLogs.length > 0 && (
        <div
          className="rounded-xl border overflow-hidden"
          style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  {['Время', 'Ученик', 'Задание', 'Тип', 'Детали', 'Отправка'].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="transition-colors"
                    style={{ borderBottom: '1px solid var(--border-subtle)' }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)';
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.background = 'transparent';
                    }}
                  >
                    {/* Time */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {formatTime(log.timestamp)}
                      </div>
                      <div className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {formatRelative(log.timestamp)}
                      </div>
                    </td>

                    {/* Student */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold"
                          style={{
                            background: 'var(--accent-primary)',
                            color: 'var(--bg-primary)',
                          }}
                        >
                          {log.studentName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium" style={{ color: 'var(--text-primary)' }}>
                            {log.studentName}
                          </div>
                          <div className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>
                            {log.sessionSlug}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Assignment */}
                    <td className="px-4 py-3">
                      <div style={{ color: 'var(--text-secondary)' }}>
                        {log.assignmentTitle}
                      </div>
                    </td>

                    {/* Event type */}
                    <td className="px-4 py-3">
                      <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
                        style={
                          log.eventType === 'tab_switch'
                            ? {
                                background: 'rgba(249, 226, 175, 0.1)',
                                color: 'var(--warning)',
                                border: '1px solid rgba(249, 226, 175, 0.2)',
                              }
                            : {
                                background: 'rgba(243, 139, 168, 0.1)',
                                color: 'var(--error)',
                                border: '1px solid rgba(243, 139, 168, 0.2)',
                              }
                        }
                      >
                        {log.eventType === 'tab_switch' ? (
                          <>
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                            </svg>
                            Сворачивание
                          </>
                        ) : (
                          <>
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                            Вставка
                          </>
                        )}
                      </span>
                    </td>

                    {/* Details */}
                    <td className="px-4 py-3">
                      {log.details ? (
                        <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                          {(() => {
                            try {
                              const d = JSON.parse(log.details);
                              if (log.eventType === 'paste' && d.contentLength !== undefined) {
                                return `${d.contentLength} символов`;
                              }
                              if (log.eventType === 'tab_switch' && d.hiddenAt) {
                                return `свёрнуто в ${formatTime(d.hiddenAt)}`;
                              }
                              return log.details;
                            } catch {
                              return log.details;
                            }
                          })()}
                        </span>
                      ) : (
                        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>

                    {/* Submission link */}
                    <td className="px-4 py-3">
                      <Link
                        to={`/submissions/${log.submissionId}`}
                        className="text-xs font-medium transition-colors hover:underline"
                        style={{ color: 'var(--accent-primary)' }}
                      >
                        v{log.submissionVersion} →
                      </Link>
                      <div className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {formatRelative(log.submittedAt)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {filteredLogs.map((log) => (
              <div key={log.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-8 h-8 rounded-md flex items-center justify-center text-sm font-bold"
                      style={{ background: 'var(--accent-primary)', color: 'var(--bg-primary)' }}
                    >
                      {log.studentName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>
                        {log.studentName}
                      </div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {log.assignmentTitle}
                      </div>
                    </div>
                  </div>
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-medium"
                    style={
                      log.eventType === 'tab_switch'
                        ? { background: 'rgba(249,226,175,0.1)', color: 'var(--warning)' }
                        : { background: 'rgba(243,139,168,0.1)', color: 'var(--error)' }
                    }
                  >
                    {log.eventType === 'tab_switch' ? 'Сворачивание' : 'Вставка'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
                  <span>{formatRelative(log.timestamp)}</span>
                  <Link to={`/submissions/${log.submissionId}`} style={{ color: 'var(--accent-primary)' }}>
                    v{log.submissionVersion} →
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="px-4 py-3 text-xs" style={{ color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)' }}>
            Показано {filteredLogs.length} из {logs.length} событий
          </div>
        </div>
      )}
    </div>
  );
}
