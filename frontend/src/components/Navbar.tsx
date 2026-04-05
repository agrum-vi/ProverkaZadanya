import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Navbar() {
  const { teacher, isAuthenticated, logout } = useAuth();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav
      className="sticky top-0 z-50 border-b"
      style={{
        background: 'var(--bg-secondary)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-14">
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2.5 group">
              <span
                className="flex items-center justify-center w-8 h-8 rounded-lg text-sm font-bold transition-all duration-200 group-hover:scale-105"
                style={{
                  background: 'var(--accent-primary)',
                  color: 'var(--bg-primary)',
                }}
              >
                <span className="font-mono text-xs">&gt; cc</span>
              </span>
              <span className="text-base font-semibold tracking-tight font-heading" style={{ color: 'var(--text-primary)' }}>
                ClassroomCoder
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-1">
            {isAuthenticated ? (
              <>
                {[
                  { path: '/dashboard', label: 'Панель' },
                  { path: '/assignments', label: 'Задания' },
                  { path: '/sessions', label: 'Сессии' },
                  { path: '/cheat-logs', label: 'Подозрительные' },
                ].map((link) => (
                  <Link
                    key={link.path}
                    to={link.path}
                    className="relative px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200"
                    style={{
                      color: isActive(link.path) ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    }}
                  >
                    {link.label}
                    {isActive(link.path) && (
                      <span
                        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full"
                        style={{ background: 'var(--accent-primary)' }}
                      />
                    )}
                  </Link>
                ))}
                <Link
                  to="/profile"
                  className="flex items-center gap-2 ml-2 px-3 py-1.5 rounded-lg text-sm transition-all duration-200 hover:opacity-80"
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <div
                    className="w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold"
                    style={{
                      background: 'var(--accent-primary)',
                      color: 'var(--bg-primary)',
                    }}
                  >
                    {teacher?.name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                  <span>{teacher?.name}</span>
                </Link>
                <button
                  onClick={logout}
                  className="px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200"
                  style={{ color: 'var(--text-muted)' }}
                  onMouseEnter={(e) => {
                    (e.target as HTMLElement).style.color = 'var(--error)';
                  }}
                  onMouseLeave={(e) => {
                    (e.target as HTMLElement).style.color = 'var(--text-muted)';
                  }}
                >
                  Выйти
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Войти
                </Link>
                <Link to="/register" className="btn-primary">
                  Регистрация
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
