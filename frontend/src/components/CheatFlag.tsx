import { useState } from 'react';

interface CheatFlagProps {
  count: number;
  logs?: Array<{ eventType: string; timestamp: string }>;
}

export default function CheatFlag({ count, logs }: CheatFlagProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (count === 0) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-all duration-200"
        style={{
          background: 'rgba(243, 139, 168, 0.1)',
          color: 'var(--error)',
          border: '1px solid rgba(243, 139, 168, 0.2)',
        }}
        role="alert"
        aria-label={`Обнаружено ${count} событий подозрительной активности`}
      >
        <svg
          className="w-3.5 h-3.5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
        <span>{count}</span>
      </button>

      {isOpen && logs && logs.length > 0 && (
        <div
          className="absolute z-50 left-0 bottom-full mb-2 w-72 rounded-xl p-4 animate-scale-in"
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-default)',
            boxShadow: 'var(--shadow-lg)',
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--error)' }}>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              Подозрительная активность
            </p>
            <button
              onClick={() => setIsOpen(false)}
              className="transition-colors"
              style={{ color: 'var(--text-muted)' }}
              onMouseEnter={(e) => { (e.target as HTMLElement).style.color = 'var(--text-secondary)'; }}
              onMouseLeave={(e) => { (e.target as HTMLElement).style.color = 'var(--text-muted)'; }}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <ul className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {logs.map((log, index) => (
              <li
                key={log.timestamp + index}
                className="text-xs flex items-center gap-2 p-2 rounded-lg transition-colors"
                style={{
                  background: 'var(--bg-elevated)',
                  color: 'var(--text-secondary)',
                }}
              >
                <span
                  className="inline-block w-2 h-2 rounded-full flex-shrink-0"
                  style={{
                    background: log.eventType === 'tab_switch' ? '#fab387' : '#f9e2af',
                  }}
                />
                <span className="capitalize flex-1">
                  {log.eventType.replace('_', ' ')}
                </span>
                <span className="flex-shrink-0" style={{ color: 'var(--text-muted)' }}>
                  {new Date(log.timestamp).toLocaleTimeString()}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
