import { Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { StudentProvider } from './contexts/StudentContext';
import { ToastProvider, useToast } from './contexts/ToastContext';
import Navbar from './components/Navbar';
import Toast from './components/Toast';
import { useEffect, useRef, useState } from 'react';

// Teacher pages
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import AssignmentDetailPage from './pages/AssignmentDetailPage';
import SubmissionReviewPage from './pages/SubmissionReviewPage';
import AssignmentsPage from './pages/AssignmentsPage';
import CreateAssignmentPage from './pages/CreateAssignmentPage';
import SessionCreatePage from './pages/SessionCreatePage';
import CheatLogsPage from './pages/CheatLogsPage';
import EditAssignmentPage from './pages/EditAssignmentPage';
import SessionsPage from './pages/SessionsPage';
import SessionResultsPage from './pages/SessionResultsPage';

// Student pages
import JoinSessionPage from './pages/JoinSessionPage';
import WorkspacePage from './pages/WorkspacePage';
import NotFoundPage from './pages/NotFoundPage';
import ProfilePage from './pages/ProfilePage';

// Protected route wrapper for teacher
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-primary)' }}>
        <div className="relative">
          <div className="w-12 h-12 rounded-full border-2 border-border-subtle" />
          <div className="absolute inset-0 w-12 h-12 rounded-full border-2 border-transparent border-t-peach animate-spin" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

// Teacher layout with navbar
function TeacherLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-primary)' }}>
      <Navbar />
      <main className="relative z-10">{children}</main>
    </div>
  );
}

// Landing page — Catppuccin/IDE aesthetic (polished)
function LandingPage() {
  const { isAuthenticated, isLoading } = useAuth();
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const { error: showError } = useToast();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-primary)' }}>
        <div className="relative">
          <div className="w-12 h-12 rounded-full border-2 border-border-subtle" />
          <div className="absolute inset-0 w-12 h-12 rounded-full border-2 border-transparent border-t-peach animate-spin" />
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);
    try {
      if (authMode === 'login') {
        await login(email, password);
      } else {
        await register(email, password, name);
      }
      navigate('/dashboard');
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as { response?: { data?: { error?: string } } };
        const msg = axiosErr.response?.data?.error || 'Ошибка';
        setFormError(msg);
        showError('Ошибка', msg);
      } else {
        setFormError('Не удалось подключиться');
        showError('Ошибка', 'Проверьте подключение');
      }
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-primary)' }}>
      <div className="fixed inset-0 pointer-events-none opacity-[0.015]" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")` }} />

      {/* ===================== HERO ===================== */}
      <section className="relative min-h-screen flex flex-col items-center justify-center px-4 overflow-hidden">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full opacity-20" style={{ background: 'radial-gradient(circle, rgba(250,179,135,0.3), transparent 70%)', filter: 'blur(100px)' }} />

        <div className="relative z-10 text-center max-w-4xl mx-auto animate-fade-in-up">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-6" style={{ background: 'rgba(250,179,135,0.08)', border: '1px solid rgba(250,179,135,0.15)' }}>
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--success)' }} />
            <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Бесплатно для преподавателей</span>
          </div>

          <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold tracking-tight leading-[0.95] mb-6 font-heading">
            <span style={{ color: 'var(--text-primary)' }}>Уроки</span>
            <br />
            <span className="bg-gradient-to-r from-peach via-peach-light to-lavender bg-clip-text text-transparent">программирования</span>
            <br />
            <span style={{ color: 'var(--text-primary)' }}>без сложностей</span>
          </h1>

          <p className="text-lg sm:text-xl max-w-xl mx-auto mb-10 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Создавайте задания, запускайте сессии и получайте решения учеников — всё в одном месте.
          </p>

          {/* IDE Window with Auth Forms */}
          <div className="terminal-window max-w-lg mx-auto text-left animate-fade-in" style={{ animationDelay: '0.3s', animationFillMode: 'both', boxShadow: '0 20px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.05)' }}>
            <div className="terminal-header">
              <div className="terminal-dot terminal-dot-red" />
              <div className="terminal-dot terminal-dot-yellow" />
              <div className="terminal-dot terminal-dot-green" />
              <span className="ml-3 text-xs font-mono" style={{ color: 'var(--text-muted)' }}>classroom-coder — auth</span>
            </div>

            {/* Tab bar */}
            <div className="flex border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <button
                onClick={() => { setAuthMode('login'); setFormError(''); }}
                className="flex-1 px-4 py-2.5 text-xs font-mono transition-colors"
                style={{
                  color: authMode === 'login' ? 'var(--text-primary)' : 'var(--text-muted)',
                  background: authMode === 'login' ? 'var(--bg-primary)' : 'var(--bg-secondary)',
                  borderBottom: authMode === 'login' ? '2px solid var(--accent-primary)' : '2px solid transparent',
                }}
              >
                login.py
              </button>
              <button
                onClick={() => { setAuthMode('register'); setFormError(''); }}
                className="flex-1 px-4 py-2.5 text-xs font-mono transition-colors"
                style={{
                  color: authMode === 'register' ? 'var(--text-primary)' : 'var(--text-muted)',
                  background: authMode === 'register' ? 'var(--bg-primary)' : 'var(--bg-secondary)',
                  borderBottom: authMode === 'register' ? '2px solid var(--accent-primary)' : '2px solid transparent',
                }}
              >
                register.py
              </button>
            </div>

            {/* Form area */}
            <div className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                {formError && (
                  <div className="px-3 py-2 rounded-lg text-xs" style={{ background: 'rgba(243,139,168,0.08)', border: '1px solid rgba(243,139,168,0.15)', color: 'var(--error)' }}>
                    {formError}
                  </div>
                )}

                {authMode === 'register' && (
                  <div>
                    <label className="block text-xs font-mono mb-1.5" style={{ color: 'var(--text-muted)' }}>
                      <span style={{ color: 'var(--accent-primary)' }}>&gt;</span> имя
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="input-field"
                      placeholder="Иванов Иван"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-mono mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    <span style={{ color: 'var(--accent-primary)' }}>&gt;</span> email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-field"
                    placeholder="you@example.com"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    <span style={{ color: 'var(--accent-primary)' }}>&gt;</span> пароль
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-field"
                    placeholder="Минимум 6 символов"
                  />
                </div>

                <button
                  type="submit"
                  disabled={formLoading}
                  className="btn-primary w-full py-3 text-sm"
                >
                  {formLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      {authMode === 'login' ? 'Входим...' : 'Создаём...'}
                    </span>
                  ) : (
                    authMode === 'login' ? 'Войти' : 'Создать аккаунт'
                  )}
                </button>
              </form>

              {/* Terminal output */}
              <div className="mt-4 pt-3 border-t font-mono text-[10px]" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                <span style={{ color: 'var(--success)' }}>✓</span> {authMode === 'login' ? 'Готов ко входу' : 'Готов к регистрации'}
                <span className="inline-block w-1.5 h-3 ml-0.5 align-middle" style={{ background: 'var(--accent-primary)', animation: 'blink 1s step-end infinite' }} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== FEATURES ===================== */}
      <section className="py-24 px-4">
        <div className="max-w-6xl mx-auto">
          <InViewFade>
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 font-heading" style={{ color: 'var(--text-primary)' }}>
                Всё для{' '}
                <span className="bg-gradient-to-r from-peach to-lavender bg-clip-text text-transparent">
                  урока кода
                </span>
              </h2>
              <p className="text-lg max-w-2xl mx-auto" style={{ color: 'var(--text-secondary)' }}>
                Инструменты, которые делают преподавание программирования проще.
              </p>
            </div>
          </InViewFade>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                filename: 'timer.py',
                title: 'Таймер',
                description: 'Установите время на задание. Код отправится автоматически.',
                icon: (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                ),
              },
              {
                filename: 'anticheat.py',
                title: 'Античит',
                description: 'Отслеживание переключения вкладок и вставки кода.',
                icon: (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                  </svg>
                ),
              },
              {
                filename: 'editor.py',
                title: 'Редактор кода',
                description: 'Monaco Editor с подсветкой Python и автодополнением.',
                icon: (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
                  </svg>
                ),
              },
              {
                filename: 'checker.py',
                title: 'Проверка кода',
                description: 'Ученики запускают код прямо в браузере через Pyodide (WebAssembly).',
                icon: (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" />
                  </svg>
                ),
              },
              {
                filename: 'grader.py',
                title: 'Оценки',
                description: 'Оценивайте работы и оставляйте комментарии.',
                icon: (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                ),
              },
              {
                filename: 'session.py',
                title: 'Ссылка вместо аккаунта',
                description: 'Ученики переходят по ссылке — никаких регистраций.',
                icon: (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m9.86-2.56a4.5 4.5 0 00-1.242-7.244l-4.5-4.5a4.5 4.5 0 00-6.364 6.364L4.34 8.87" />
                  </svg>
                ),
              },
            ].map((feature, i) => (
              <InViewFade key={feature.filename} delay={i * 80}>
                <div
                  className="rounded-xl p-6 transition-all duration-200 hover:-translate-y-1 cursor-default group"
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'rgba(250,179,135,0.1)', color: 'var(--accent-primary)' }}>
                      {feature.icon}
                    </div>
                    <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                      {feature.filename}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold mb-2 font-heading" style={{ color: 'var(--text-primary)' }}>
                    {feature.title}
                  </h3>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {feature.description}
                  </p>
                </div>
              </InViewFade>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== HOW IT WORKS ===================== */}
      <section className="py-24 px-4" style={{ background: 'var(--bg-secondary)' }}>
        <div className="max-w-5xl mx-auto">
          <InViewFade>
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 font-heading" style={{ color: 'var(--text-primary)' }}>
                Как это{' '}
                <span className="bg-gradient-to-r from-peach to-lavender bg-clip-text text-transparent">
                  работает
                </span>
              </h2>
            </div>
          </InViewFade>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Создайте задание', desc: 'Напишите условие, добавьте стартовый код.' },
              { step: '02', title: 'Запустите сессию', desc: 'Выберите задания, получите ссылку.' },
              { step: '03', title: 'Ученики пишут код', desc: 'Переходят по ссылке и решают.' },
              { step: '04', title: 'Оцените работы', desc: 'Просматривайте решения и античит.' },
            ].map((item, i) => (
              <InViewFade key={item.step} delay={i * 100}>
                <div className="relative">
                  <div className="text-5xl font-bold mb-3 font-mono" style={{ color: 'var(--accent-primary)', opacity: 0.15 }}>{item.step}</div>
                  <h3 className="text-lg font-semibold mb-2 font-heading" style={{ color: 'var(--text-primary)' }}>
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {item.desc}
                  </p>
                </div>
              </InViewFade>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== TESTIMONIAL ===================== */}
      <section className="py-24 px-4">
        <div className="max-w-3xl mx-auto">
          <InViewFade>
            <div className="rounded-xl p-8 sm:p-10 text-center" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
              <svg className="w-8 h-8 mx-auto mb-4" style={{ color: 'var(--accent-primary)', opacity: 0.3 }} fill="currentColor" viewBox="0 0 24 24">
                <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
              </svg>
              <blockquote>
                <p className="text-lg leading-relaxed mb-6 italic" style={{ color: 'var(--text-secondary)' }}>
                  Наконец-то удобный инструмент для уроков информатики. Ученики сразу начинают писать код, а я вижу все их решения в одном месте.
                </p>
                <footer className="flex items-center justify-center gap-3">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm" style={{ background: 'var(--bg-elevated)', color: 'var(--accent-primary)' }}>
                    У
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Преподаватель информатики</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Средняя школа</div>
                  </div>
                </footer>
              </blockquote>
            </div>
          </InViewFade>
        </div>
      </section>

      {/* ===================== CTA ===================== */}
      <section className="py-24 px-4" style={{ background: 'var(--bg-secondary)' }}>
        <div className="max-w-3xl mx-auto text-center">
          <InViewFade>
            <h2 className="text-4xl sm:text-5xl font-bold mb-4 font-heading" style={{ color: 'var(--text-primary)' }}>
              Готовы{' '}
              <span className="bg-gradient-to-r from-peach to-lavender bg-clip-text text-transparent">начать?</span>
            </h2>
            <p className="text-lg mb-8 max-w-xl mx-auto" style={{ color: 'var(--text-secondary)' }}>
              Создайте аккаунт за 30 секунд и проведите первый урок.
            </p>
            <Link to="/register" className="btn-primary px-10 py-4 text-base">
              Начать бесплатно
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </Link>
          </InViewFade>
        </div>
      </section>

      {/* ===================== FOOTER ===================== */}
      <footer className="py-8 px-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="max-w-6xl mx-auto text-center">
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            &copy; 2026 ClassroomCoder. Платформа для проведения уроков программирования.
          </p>
        </div>
      </footer>
    </div>
  );
}

// ===================== HELPER COMPONENTS =====================

/** Intersection Observer hook — triggers once when element enters viewport */
function useInView(threshold = 0.15) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold }
    );

    observer.observe(el);
    return () => observer.unobserve(el);
  }, [threshold]);

  return { ref, isVisible };
}

/** Wrapper that fades in when scrolled into view */
function InViewFade({
  children,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const { ref, isVisible } = useInView();

  return (
    <div
      ref={ref}
      className={`transition-all duration-500 ease-out ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
      } ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Toast />
        <Routes>
          {/* Public student routes */}
          <Route
            path="/join/:slug"
            element={
              <StudentProvider>
                <JoinSessionPage />
              </StudentProvider>
            }
          />
          <Route
            path="/workspace/:token"
            element={
              <StudentProvider>
                <WorkspacePage />
              </StudentProvider>
            }
          />

          {/* Teacher auth routes (public) */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Teacher protected routes */}
          <Route
            path="/dashboard"
            element={
              <TeacherLayout>
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              </TeacherLayout>
            }
          />
          <Route
            path="/assignments"
            element={
              <TeacherLayout>
                <ProtectedRoute>
                  <AssignmentsPage />
                </ProtectedRoute>
              </TeacherLayout>
            }
          />
          <Route
            path="/assignments/new"
            element={
              <TeacherLayout>
                <ProtectedRoute>
                  <CreateAssignmentPage />
                </ProtectedRoute>
              </TeacherLayout>
            }
          />
          <Route
            path="/assignments/:id"
            element={
              <TeacherLayout>
                <ProtectedRoute>
                  <AssignmentDetailPage />
                </ProtectedRoute>
              </TeacherLayout>
            }
          />
          <Route
            path="/sessions/new"
            element={
              <TeacherLayout>
                <ProtectedRoute>
                  <SessionCreatePage />
                </ProtectedRoute>
              </TeacherLayout>
            }
          />
          <Route
            path="/submissions/:id"
            element={
              <TeacherLayout>
                <ProtectedRoute>
                  <SubmissionReviewPage />
                </ProtectedRoute>
              </TeacherLayout>
            }
          />
          <Route
            path="/cheat-logs"
            element={
              <TeacherLayout>
                <ProtectedRoute>
                  <CheatLogsPage />
                </ProtectedRoute>
              </TeacherLayout>
            }
          />
          <Route
            path="/sessions"
            element={
              <TeacherLayout>
                <ProtectedRoute>
                  <SessionsPage />
                </ProtectedRoute>
              </TeacherLayout>
            }
          />
          <Route
            path="/assignments/:id/edit"
            element={
              <TeacherLayout>
                <ProtectedRoute>
                  <EditAssignmentPage />
                </ProtectedRoute>
              </TeacherLayout>
            }
          />
          <Route
            path="/sessions/:id/results"
            element={
              <TeacherLayout>
                <ProtectedRoute>
                  <SessionResultsPage />
                </ProtectedRoute>
              </TeacherLayout>
            }
          />

          {/* Landing / redirect */}
          <Route path="/" element={<LandingPage />} />

          {/* Catch all — 404 */}
          <Route path="*" element={<NotFoundPage />} />
          <Route
            path="/profile"
            element={
              <TeacherLayout>
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              </TeacherLayout>
            }
          />
        </Routes>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
