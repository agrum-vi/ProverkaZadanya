import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { sessionsApi, studentsApi } from '../api';
import type { SessionDetail } from '../types';

export default function JoinSessionPage() {
  const { slug } = useParams<{ slug: string }>();
  const [sessionData, setSessionData] = useState<SessionDetail | null>(null);
  const [studentName, setStudentName] = useState('');
  const [nameError, setNameError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    loadSession();
  }, [slug]);

  const loadSession = async () => {
    if (!slug) return;
    try {
      const res = await sessionsApi.getBySlug(slug);
      setSessionData(res.data);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as { response?: { status?: number; data?: { error?: string } } };
        if (axiosErr.response?.status === 410) {
          setError('Эта сессия завершена');
        } else {
          setError(axiosErr.response?.data?.error || 'Сессия не найдена');
        }
      } else {
        setError('Не удалось загрузить сессию');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const validateName = (name: string): string => {
    const trimmed = name.trim();
    if (trimmed.length < 2) return 'Имя должно быть минимум 2 символа';
    if (trimmed.length > 100) return 'Имя не должно превышать 100 символов';
    if (!/^[a-zA-Zа-яА-ЯёЁ0-9\s\-]+$/.test(trimmed)) {
      return 'Имя может содержать только буквы, цифры, пробелы и дефисы';
    }
    return '';
  };

  const handleNameChange = (value: string) => {
    setStudentName(value);
    if (nameError) {
      setNameError(validateName(value));
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = studentName.trim();
    const validationError = validateName(studentName);
    if (validationError) {
      setNameError(validationError);
      return;
    }

    setIsJoining(true);
    setNameError('');
    try {
      const res = await studentsApi.join({
        sessionSlug: slug!,
        studentName: trimmed,
      });
      navigate(`/workspace/${res.data.studentToken}`);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as { response?: { data?: { error?: string } } };
        const msg = axiosErr.response?.data?.error || 'Не удалось присоединиться';
        // If backend validation error, parse it
        const errors = (axiosErr.response?.data as { errors?: Array<{ msg: string }> })?.errors;
        if (errors && errors.length > 0) {
          setNameError(errors[0].msg);
        } else {
          setError(msg);
        }
      } else {
        setError('Не удалось присоединиться к сессии');
      }
    } finally {
      setIsJoining(false);
    }
  };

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

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4"
      style={{ background: 'var(--bg-primary)' }}
    >
      <div className="w-full max-w-md animate-fade-in-up">
        {/* Header */}
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4"
            style={{
              background: 'var(--accent-primary)',
              color: 'var(--bg-primary)',
            }}
          >
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 14l9-5-9-5-9 5 9 5z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold tracking-tight font-heading" style={{ color: 'var(--text-primary)' }}>
            Присоединиться к сессии
          </h2>
          {sessionData && (
            <div className="mt-4 space-y-2">
              {/* Assignment count */}
              <div
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium"
                style={{
                  background: 'rgba(250, 179, 135, 0.08)',
                  border: '1px solid rgba(250, 179, 135, 0.15)',
                  color: 'var(--accent-primary)',
                }}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                В этой сессии {sessionData.assignments.length} задани
                {sessionData.assignments.length === 1 ? 'е' : sessionData.assignments.length >= 2 && sessionData.assignments.length <= 4 ? 'я' : 'й'}
              </div>

              {/* Assignment titles */}
              <div className="text-left space-y-1 mt-2">
                {sessionData.assignments
                  .sort((a, b) => a.order - b.order)
                  .map((a) => (
                    <div key={a.id} className="text-sm flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
                      <span
                        className="inline-flex items-center justify-center w-5 h-5 rounded-md text-xs font-bold flex-shrink-0"
                        style={{
                          background: 'var(--bg-elevated)',
                          color: 'var(--text-muted)',
                        }}
                      >
                        {a.order + 1}
                      </span>
                      <span className="truncate">{a.title}</span>
                      {a.timeLimitMin > 0 && (
                        <span className="text-xs ml-auto flex-shrink-0" style={{ color: 'var(--warning)' }}>{a.timeLimitMin} мин</span>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        {error && (
          <div
            className="px-4 py-3 rounded-lg mb-6 flex items-center gap-2"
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

        {sessionData && (
          <div className="card">
            <form className="space-y-5" onSubmit={handleJoin}>
              <div>
                <label htmlFor="studentName" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Ваше имя
                </label>
                <input
                  id="studentName"
                  name="studentName"
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="input-field text-lg py-3.5"
                  placeholder="Введите ваше полное имя"
                  autoFocus
                />
                {nameError && (
                  <p className="text-xs mt-1" style={{ color: 'var(--error)' }}>{nameError}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isJoining || !studentName.trim()}
                className="btn-primary w-full py-3.5 text-lg"
              >
                {isJoining ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Подключаемся...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    Начать
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  </span>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
