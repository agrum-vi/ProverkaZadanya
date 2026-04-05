import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useStudent } from '../contexts/StudentContext';
import { submissionsApi, cheatLogsApi } from '../api';
import CodeEditor from '../components/CodeEditor';
import Timer from '../components/Timer';
import AssignmentTabs from '../components/AssignmentTabs';
import ProgressTracker from '../components/ProgressTracker';
import CodeChecker from '../components/CodeChecker';

export default function WorkspacePage() {
  const { token } = useParams<{ token: string }>();
  const { assignments, studentSession, session, isLoading, loadSession } = useStudent();
  const [activeAssignmentIndex, setActiveAssignmentIndex] = useState(0);
  const [codeMap, setCodeMap] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [lastSubmissions, setLastSubmissions] = useState<Record<string, string>>({});
  const [isTimerActive, setIsTimerActive] = useState(true);
  const [showDescription, setShowDescription] = useState(true);
  const [hasPasted, setHasPasted] = useState(false);
  const [submittedIds, setSubmittedIds] = useState<Set<string>>(new Set());
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [timeExpired, setTimeExpired] = useState(false);
  const latestSubmissionId = useRef<string | null>(null);
  const tabSwitchCooldownRef = useRef(false);
  const pasteCooldownRef = useRef(false);
  const activeCodeRef = useRef('');
  const cheatEventBufferRef = useRef<Array<{ eventType: string; details: string }>>([]);

  useEffect(() => {
    if (token) {
      loadSession(token);
    }
  }, [token, loadSession]);

  useEffect(() => {
    if (assignments.length > 0) {
      const initialCodeMap: Record<string, string> = {};
      assignments.forEach((a) => {
        const saved = localStorage.getItem(`draft:${token}:${a.id}`);
        initialCodeMap[a.id] = saved ?? (a.starterCode || '');
      });
      setCodeMap(initialCodeMap);
    }
  }, [assignments, token]);

  // Auto-save code to localStorage on every change
  useEffect(() => {
    if (!token) return;
    Object.entries(codeMap).forEach(([assignmentId, code]) => {
      localStorage.setItem(`draft:${token}:${assignmentId}`, code);
    });
  }, [codeMap, token]);

  // Online/offline detection
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Warn before leaving with unsaved code
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      const hasUnsavedChanges = Object.values(codeMap).some((code) => code.trim().length > 0);
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [codeMap]);

  const activeAssignment = assignments[activeAssignmentIndex] || null;
  const activeCode = codeMap[activeAssignment?.id || ''] || '';

  useEffect(() => {
    activeCodeRef.current = activeCode;
  }, [activeCode]);

  // Anti-cheat: Tab visibility — separate cooldown
  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (document.hidden && !tabSwitchCooldownRef.current) {
        tabSwitchCooldownRef.current = true;
        const event = {
          eventType: 'tab_switch',
          details: JSON.stringify({ hiddenAt: new Date().toISOString() }),
        };

        if (!latestSubmissionId.current) {
          cheatEventBufferRef.current.push(event);
        } else {
          try {
            await cheatLogsApi.create(
              {
                submissionId: latestSubmissionId.current,
                ...event,
              },
              token || ''
            );
          } catch (e) {
            console.error('[Anti-cheat] Failed to log tab_switch:', e);
          }
        }
        setTimeout(() => {
          tabSwitchCooldownRef.current = false;
        }, 5000);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () =>
      document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [token]);

  // Anti-cheat: Paste detection — separate cooldown
  const handlePaste = useCallback(async () => {
    if (!pasteCooldownRef.current) {
      pasteCooldownRef.current = true;
      setHasPasted(true);

      const contentLength = activeCodeRef.current.length;

      const event = {
        eventType: 'paste',
        details: JSON.stringify({ contentLength, timestamp: Date.now() }),
      };

      if (!latestSubmissionId.current) {
        cheatEventBufferRef.current.push(event);
      } else {
        try {
          await cheatLogsApi.create(
            {
              submissionId: latestSubmissionId.current,
              ...event,
            },
            token || ''
          );
        } catch (e) {
          console.error('[Anti-cheat] Failed to log paste:', e);
        }
      }
      setTimeout(() => {
        pasteCooldownRef.current = false;
      }, 5000);
    }
  }, [token]);

  const handleSubmit = useCallback(async () => {
    if (!token || !activeAssignment || !activeCode.trim()) {
      setError('Напишите код перед отправкой');
      return;
    }

    setIsSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const res = await submissionsApi.create(
        { code: activeCode, assignmentId: activeAssignment.id, runCode: true },
        token
      );
      const newSubmissionId = res.data.submission.id;
      latestSubmissionId.current = newSubmissionId;

      const bufferedEvents = cheatEventBufferRef.current;
      cheatEventBufferRef.current = [];
      for (const event of bufferedEvents) {
        try {
          await cheatLogsApi.create(
            { submissionId: newSubmissionId, ...event },
            token || ''
          );
        } catch (e) {
          console.error('[Anti-cheat] Failed to replay buffered event:', e);
        }
      }

      setLastSubmissions((prev) => ({
        ...prev,
        [activeAssignment.id]: `Отправлено v${res.data.submission.version} в ${new Date().toLocaleTimeString()}`,
      }));
      setSubmittedIds((prev) => new Set(prev).add(activeAssignment.id));
      setSuccess(
        `Работа v${res.data.submission.version} успешно сохранена!`
      );
      setTimeout(() => setSuccess(''), 5000);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as { response?: { data?: { error?: string } } };
        setError(axiosErr.response?.data?.error || 'Не удалось отправить');
      } else {
        setError('Не удалось отправить');
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [token, activeAssignment, activeCode]);

  const handleTimerExpire = useCallback(() => {
    setIsTimerActive(false);
    setTimeExpired(true);
    // Auto-submit if there's code
    if (activeCode.trim()) {
      handleSubmit();
    }
  }, [handleSubmit, activeCode]);

  const handleCodeChange = useCallback((value: string) => {
    if (!activeAssignment) return;
    setCodeMap((prev) => ({
      ...prev,
      [activeAssignment.id]: value,
    }));
  }, [activeAssignment]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen" style={{ background: 'var(--bg-primary)' }}>
        <div className="relative">
          <div className="w-12 h-12 rounded-full border-2 border-border-subtle" />
          <div className="absolute inset-0 w-12 h-12 rounded-full border-2 border-transparent border-t-peach animate-spin" />
        </div>
      </div>
    );
  }

  if (assignments.length === 0 || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-primary)' }}>
        <div className="text-center">
          <div
            className="inline-flex items-center justify-center w-16 h-16 rounded-xl mb-4"
            style={{ background: 'rgba(243, 139, 168, 0.08)', border: '1px solid rgba(243, 139, 168, 0.15)' }}
          >
            <svg className="w-8 h-8" style={{ color: 'var(--error)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold mb-2 font-heading" style={{ color: 'var(--text-primary)' }}>
            Сессия не найдена
          </h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            Эта сессия могла завершиться или ссылка недействительна.
          </p>
        </div>
      </div>
    );
  }

  const timerMinutes = assignments.reduce((sum, a) => sum + a.timeLimitMin, 0) || 0;
  const isMultiAssignment = assignments.length >= 2;

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg-secondary)' }}>
      {/* Header */}
      <header
        className="px-4 py-3 sticky top-0 z-50 border-b"
        style={{
          background: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="max-w-[1920px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: 'var(--accent-primary)' }}
            >
              <span className="text-xs font-bold font-mono" style={{ color: 'var(--bg-primary)' }}>&gt; cc</span>
            </div>
            <div>
              <h1 className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>
                {activeAssignment?.title || 'Задание'}
              </h1>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {studentSession?.studentName}
                {isMultiAssignment && (
                  <span className="ml-2" style={{ color: 'var(--accent-primary)' }}>
                    · {activeAssignmentIndex + 1} из {assignments.length}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {hasPasted && (
              <span
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5"
                style={{
                  background: 'rgba(249, 226, 175, 0.1)',
                  border: '1px solid rgba(249, 226, 175, 0.2)',
                  color: 'var(--warning)',
                }}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                Обнаружена вставка
              </span>
            )}
            {timerMinutes > 0 ? (
              <Timer
                minutes={timerMinutes}
                onExpire={handleTimerExpire}
                isActive={isTimerActive}
              />
            ) : (
              <span
                className="px-4 py-2 rounded-xl text-sm font-medium"
                style={{
                  background: 'rgba(166, 227, 161, 0.08)',
                  border: '1px solid rgba(166, 227, 161, 0.15)',
                  color: 'var(--success)',
                }}
              >
                Без лимита
              </span>
            )}
            <button
              onClick={handleSubmit}
              disabled={isSubmitting || !isTimerActive || timeExpired}
              className="px-5 py-2 rounded-lg font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              style={{
                background: 'var(--success)',
                color: 'var(--bg-primary)',
              }}
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                />
              </svg>
              {isSubmitting ? 'Отправка...' : timeExpired ? 'Время вышло' : lastSubmissions[activeAssignment?.id || ''] ? 'Переотправить' : 'Отправить'}
            </button>
          </div>
        </div>
      </header>

      {/* Time expired banner */}
      {timeExpired && (
        <div className="px-4 py-2">
          <div className="max-w-[1920px] mx-auto">
            <div
              className="px-4 py-2.5 rounded-lg text-sm flex items-center gap-2"
              style={{
                background: 'rgba(243, 139, 168, 0.08)',
                border: '1px solid rgba(243, 139, 168, 0.15)',
                color: 'var(--error)',
              }}
              role="alert"
            >
              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Время вышло. Ваш код был автоматически отправлен.
            </div>
          </div>
        </div>
      )}

      {/* Offline banner */}
      {!isOnline && (
        <div className="px-4 py-2">
          <div className="max-w-[1920px] mx-auto">
            <div
              className="px-4 py-2.5 rounded-lg text-sm flex items-center gap-2"
              style={{
                background: 'rgba(249, 226, 175, 0.08)',
                border: '1px solid rgba(249, 226, 175, 0.15)',
                color: 'var(--warning)',
              }}
              role="alert"
            >
              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              Нет соединения с интернетом. Код сохраняется локально и будет отправлен при восстановлении связи.
            </div>
          </div>
        </div>
      )}

      {/* Notifications */}
      {(error || success) && (
        <div className="px-4 py-2">
          <div className="max-w-[1920px] mx-auto">
            {error && (
              <div
                className="px-4 py-2.5 rounded-lg text-sm flex items-center gap-2 animate-slide-down"
                style={{
                  background: 'rgba(243, 139, 168, 0.08)',
                  border: '1px solid rgba(243, 139, 168, 0.15)',
                  color: 'var(--error)',
                }}
                role="alert"
              >
                <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {error}
              </div>
            )}
            {success && (
              <div
                className="px-4 py-2.5 rounded-lg text-sm flex items-center gap-2 animate-slide-down"
                style={{
                  background: 'rgba(166, 227, 161, 0.08)',
                  border: '1px solid rgba(166, 227, 161, 0.15)',
                  color: 'var(--success)',
                }}
                role="alert"
              >
                <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                {success}
              </div>
            )}
          </div>
        </div>
      )}

      {lastSubmissions[activeAssignment?.id || ''] && (
        <div className="px-4 py-1">
          <div className="max-w-[1920px] mx-auto">
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{lastSubmissions[activeAssignment.id]}</p>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar for multi-assignment sessions */}
        {isMultiAssignment && (
          <aside
            className="w-56 border-r flex flex-col"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {/* Assignment tabs */}
            <div className="p-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <h2 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
                Задания
              </h2>
              <AssignmentTabs
                assignments={assignments}
                activeIndex={activeAssignmentIndex}
                onSelect={setActiveAssignmentIndex}
                submittedIds={submittedIds}
              />
            </div>

            {/* Progress */}
            <div className="p-3 mt-auto border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <ProgressTracker
                completed={submittedIds.size}
                total={assignments.length}
              />
            </div>
          </aside>
        )}

        {/* Content area */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* Assignment Description */}
          {showDescription && activeAssignment && (
            <div
              className="lg:w-1/3 border-r overflow-y-auto p-6 relative"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <button
                onClick={() => setShowDescription(false)}
                className="absolute top-4 right-4 transition-colors p-1 rounded-lg"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Скрыть описание"
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)';
                  (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
                  (e.currentTarget as HTMLElement).style.background = 'transparent';
                }}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              <h2 className="font-semibold text-lg mb-4" style={{ color: 'var(--text-primary)' }}>
                Описание задания
              </h2>
              <div className="prose prose-invert prose-sm max-w-none">
                <p className="whitespace-pre-wrap leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {activeAssignment.description}
                </p>
              </div>

              {activeAssignment.timeLimitMin > 0 && (
                <div
                  className="mt-6 p-3 rounded-lg border"
                  style={{
                    background: 'rgba(249, 226, 175, 0.08)',
                    borderColor: 'rgba(249, 226, 175, 0.15)',
                  }}
                >
                  <p className="text-sm font-medium flex items-center gap-1.5" style={{ color: 'var(--warning)' }}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Ограничение: {activeAssignment.timeLimitMin} мин
                  </p>
                  <p className="text-xs mt-1" style={{ color: 'rgba(249, 226, 175, 0.6)' }}>
                    Код будет отправлен автоматически по истечении времени.
                  </p>
                </div>
              )}

              {activeAssignment.expectedOutput && (
                <div
                  className="mt-4 p-3 rounded-lg border"
                  style={{
                    background: 'rgba(166, 227, 161, 0.08)',
                    borderColor: 'rgba(166, 227, 161, 0.15)',
                  }}
                >
                  <p className="text-sm font-medium flex items-center gap-1.5" style={{ color: 'var(--success)' }}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Доступна автопроверка
                  </p>
                  <p className="text-xs mt-1" style={{ color: 'rgba(166, 227, 161, 0.6)' }}>
                    Используйте кнопку «Проверить» под редактором кода
                  </p>
                </div>
              )}

              <div
                className="mt-6 p-3 rounded-lg border"
                style={{
                  background: 'rgba(250, 179, 135, 0.08)',
                  borderColor: 'rgba(250, 179, 135, 0.15)',
                }}
              >
                <p className="text-sm font-medium flex items-center gap-1.5" style={{ color: 'var(--accent-primary)' }}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Подсказки
                </p>
                <ul className="text-xs mt-2 space-y-1.5 list-disc list-inside" style={{ color: 'rgba(250, 179, 135, 0.6)' }}>
                  <li>Можно отправлять несколько раз</li>
                  <li>Только последняя отправка будет оценена</li>
                  <li>Переключение вкладок может быть записано</li>
                  {isMultiAssignment && <li>Переключайтесь между заданиями в боковой панели</li>}
                </ul>
              </div>
            </div>
          )}

          {/* Code Editor + Checker */}
          <div className="flex-1 overflow-hidden relative flex flex-col">
            {!showDescription && (
              <button
                onClick={() => setShowDescription(true)}
                className="absolute top-4 left-4 z-10 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-1.5 border"
                style={{
                  background: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Показать описание
              </button>
            )}
            <CodeEditor
              value={activeCode}
              onChange={handleCodeChange}
              height={activeAssignment?.expectedOutput ? 'calc(100vh - 320px)' : 'calc(100vh - 72px)'}
              onPaste={handlePaste}
            />

            {/* Code Checker — always visible for code execution */}
            <div className="border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <CodeChecker
                code={activeCode}
                expectedOutput={activeAssignment.expectedOutput || undefined}
                testInput={activeAssignment.testInput || undefined}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
