import { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div
      className="rounded-lg p-8 text-center font-mono animate-fade-in"
      style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
    >
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg mb-4" style={{ background: 'var(--bg-elevated)' }}>
        {icon}
      </div>
      <div className="text-sm mb-1" style={{ color: 'var(--error)' }}>
        Error: {title.toLowerCase().replace(/\s+/g, '_')}
      </div>
      <div className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
        # {description}
      </div>
      {actionLabel && onAction && (
        <button onClick={onAction} className="btn-primary text-sm">
          {actionLabel}
        </button>
      )}
    </div>
  );
}
