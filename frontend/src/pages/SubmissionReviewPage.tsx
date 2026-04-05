import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { submissionsApi, cheatLogsApi, assignmentsApi } from '../api';
import type { Submission, CheatLog, Assignment } from '../types';
import CodeEditor from '../components/CodeEditor';
import CheatFlag from '../components/CheatFlag';
import { usePyodide } from '../hooks/usePyodide';

export default function SubmissionReviewPage() {
  const { id } = useParams<{ id: string }>();
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [cheatLogs, setCheatLogs] = useState<CheatLog[]>([]);
  const [grade, setGrade] = useState('');
  const [comment, setComment] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const {
    isLoading: pyLoading,
    isRunning: pyRunning,
    output: pyOutput,
    error: pyError,
    passed: pyPassed,
    runCode: pyRun,
    checkCode: pyCheck,
  } = usePyodide();

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    if (!id) return;
    try {
      const [subRes, logsRes] = await Promise.all([
        submissionsApi.getById(id),
        cheatLogsApi.getBySubmission(id),
      ]);
      const sub = subRes.data.submission;
      setSubmission(sub);
      setCheatLogs(logsRes.data.cheatLogs);
      setGrade(sub.grade || '');
      setComment(sub.teacherComment || '');

      if (sub.assignmentId) {
        try {
          const assignmentRes = await assignmentsApi.getById(sub.assignmentId);
          setAssignment(assignmentRes.data.assignment);
        } catch {
          // Assignment may have been deleted
        }
      }
    } catch {
      setError('Не удалось загрузить работу');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;

    setIsSaving(true);
    try {
      const res = await submissionsApi.grade(id, {
        grade: grade || undefined,
        teacherComment: comment || undefined,
      });
      setSubmission(res.data.submission);
      setSuccess('Оценка сохранена');
      setTimeout(() => setSuccess(''), 3000);
    } catch {
      setError('Не удалось сохранить оценку');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRunCode = useCallback(async () => {
    if (!submission || !submission.code) return;
    if (assignment?.expectedOutput) {
      await pyCheck(submission.code, assignment.expectedOutput, assignment.testInput || undefined);
    } else {
      await pyRun(submission.code, assignment?.testInput || undefined);
    }
  }, [submission, assignment, pyRun, pyCheck]);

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

  if (!submission) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <p style={{ color: 'var(--text-secondary)' }}>Работа не найдена</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <Link
          to={assignment ? `/assignments/${assignment.id}` : '/assignments'}
          className="inline-flex items-center gap-1.5 text-sm group mb-2"
          style={{ color: 'var(--text-muted)' }}
        >
          <svg className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Назад к заданию
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-heading" style={{ color: 'var(--text-primary)' }}>
            Проверка работы
          </h1>
          {assignment && (
            <p className="mt-1" style={{ color: 'var(--text-secondary)' }}>
              Задание: <span className="font-medium" style={{ color: 'var(--accent-primary)' }}>{assignment.title}</span>
            </p>
          )}
        </div>
      </div>

      {error && (
        <div
          className="px-4 py-3 rounded-lg mb-6 flex items-center gap-2 animate-slide-down"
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
          className="px-4 py-3 rounded-lg mb-6 flex items-center gap-2 animate-slide-down"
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Code Editor */}
        <div className="lg:col-span-2">
          <div
            className="rounded-xl overflow-hidden border"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {/* Editor header */}
            <div
              className="px-4 py-3 border-b flex items-center justify-between"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs"
                  style={{
                    background: 'var(--bg-elevated)',
                    color: 'var(--accent-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {submission.studentSession?.studentName?.charAt(0)?.toUpperCase() || '?'}
                </div>
                <div>
                  <span className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>
                    {submission.studentSession?.studentName}
                  </span>
                  <span className="text-xs ml-2 font-mono" style={{ color: 'var(--text-muted)' }}>
                    v{submission.version}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {new Date(submission.submittedAt).toLocaleString()}
                </span>
                <CheatFlag count={cheatLogs.length} logs={cheatLogs} />
              </div>
            </div>
            <CodeEditor
              value={submission.code}
              onChange={() => {}}
              readOnly
              height="500px"
            />
            {/* Run code button and output */}
            <div
              className="px-4 py-3 border-t flex items-center justify-between flex-wrap gap-2"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <button
                onClick={handleRunCode}
                disabled={pyRunning || pyLoading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  background: 'var(--accent-primary)',
                  color: 'var(--bg-primary)',
                }}
              >
                {pyRunning ? (
                  <>
                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Выполняется...
                  </>
                ) : pyLoading ? (
                  <>
                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Загрузка Python...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                    Запустить
                  </>
                )}
              </button>
              <div className="flex items-center gap-2">
                {submission.passed !== null && submission.passed !== undefined && (
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                    submission.passed ? 'badge-success' : 'badge-error'
                  }`}>
                    {submission.passed ? '✓ Тест пройден' : '✗ Тест не пройден'}
                  </span>
                )}
                {pyPassed !== null && (
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                    pyPassed ? 'badge-success' : 'badge-error'
                  }`}>
                    {pyPassed ? '✓ Тест пройден (повторно)' : '✗ Тест не пройден (повторно)'}
                  </span>
                )}
              </div>
            </div>
            {(pyOutput || pyError) && (
              <div
                className="px-4 py-3 border-t"
                style={{
                  background: 'var(--bg-secondary)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {pyError ? (
                  <pre className="text-sm font-mono whitespace-pre-wrap" style={{ color: 'var(--error)' }}>{pyError}</pre>
                ) : (
                  <pre className="text-sm font-mono whitespace-pre-wrap" style={{ color: 'var(--text-secondary)' }}>{pyOutput}</pre>
                )}
              </div>
            )}
            {submission.output && !pyOutput && (
              <div
                className="px-4 py-3 border-t"
                style={{
                  background: 'var(--bg-secondary)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Результат при отправке:</p>
                <pre className="text-sm font-mono whitespace-pre-wrap" style={{ color: 'var(--text-secondary)' }}>{submission.output}</pre>
              </div>
            )}
          </div>
        </div>

        {/* Grading Panel */}
        <div>
          <div
            className="rounded-xl p-6 sticky top-20 border"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <h2 className="text-lg font-semibold mb-5 font-heading" style={{ color: 'var(--text-primary)' }}>
              Оценка и обратная связь
            </h2>

            <form onSubmit={handleSaveGrade} className="space-y-5">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Оценка
                </label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="input-field w-full"
                >
                  <option value="">Без оценки</option>
                  <option value="5">5 (Отлично)</option>
                  <option value="4">4 (Хорошо)</option>
                  <option value="3">3 (Удовлетворительно)</option>
                  <option value="2">2 (Нужно улучшить)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Комментарий
                </label>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={6}
                  className="input-field resize-none"
                  placeholder="Напишите отзыв для ученика..."
                />
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="btn-primary w-full"
              >
                {isSaving ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Сохранение...
                  </span>
                ) : (
                  'Сохранить оценку'
                )}
              </button>
            </form>

            {/* Cheat Logs */}
            {cheatLogs.length > 0 && (
              <div className="mt-6 pt-6 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-1.5" style={{ color: 'var(--error)' }}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  Подозрительная активность ({cheatLogs.length})
                </h3>
                <ul className="space-y-2">
                  {cheatLogs.map((log) => (
                    <li
                      key={log.id}
                      className="text-sm px-3 py-2.5 rounded-lg border"
                      style={{
                        background: 'rgba(243, 139, 168, 0.08)',
                        borderColor: 'rgba(243, 139, 168, 0.1)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium capitalize" style={{ color: 'var(--error)' }}>
                          {log.eventType.replace('_', ' ')}
                        </span>
                        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      {log.details && (
                        <p className="text-xs mt-1 truncate" style={{ color: 'var(--text-muted)' }}>
                          {log.details}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
