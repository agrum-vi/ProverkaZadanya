import { Link, useLocation } from 'react-router-dom';

export default function NotFoundPage() {
  const location = useLocation();

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4"
      style={{ background: 'var(--bg-primary)' }}
    >
      <div className="text-center max-w-md">
        {/* Terminal-style error */}
        <div
          className="rounded-xl overflow-hidden mb-6 text-left font-mono"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >
          {/* Terminal header */}
          <div
            className="px-4 py-2 flex items-center gap-2 border-b"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="w-3 h-3 rounded-full" style={{ background: '#f38ba8' }} />
            <div className="w-3 h-3 rounded-full" style={{ background: '#f9e2af' }} />
            <div className="w-3 h-3 rounded-full" style={{ background: '#a6e3a1' }} />
            <span className="text-xs ml-2" style={{ color: 'var(--text-muted)' }}>
              error.log
            </span>
          </div>
          {/* Terminal body */}
          <div className="p-4 text-sm space-y-1">
            <p style={{ color: 'var(--text-muted)' }}>
              <span style={{ color: 'var(--accent-primary)' }}>$</span> curl {location.pathname}
            </p>
            <p style={{ color: 'var(--error)' }}>
              Error 404: Page Not Found
            </p>
            <p style={{ color: 'var(--text-muted)' }}>
              <span style={{ color: 'var(--warning)' }}>→</span> The requested resource does not exist
            </p>
            <p style={{ color: 'var(--text-muted)' }}>
              <span style={{ color: 'var(--warning)' }}>→</span> Check the URL and try again
            </p>
            <p className="mt-2" style={{ color: 'var(--text-muted)' }}>
              <span style={{ color: 'var(--accent-primary)' }}>$</span>
              <span className="animate-pulse">_</span>
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-center gap-3">
          <Link
            to="/"
            className="px-5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200"
            style={{ background: 'var(--accent-primary)', color: 'var(--bg-primary)' }}
          >
            На главную
          </Link>
          <button
            onClick={() => window.history.back()}
            className="px-5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 border"
            style={{
              background: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            Назад
          </button>
        </div>
      </div>
    </div>
  );
}
