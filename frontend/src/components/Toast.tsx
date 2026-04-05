import { useToast, type ToastType } from '../contexts/ToastContext';

const logPrefix: Record<ToastType, string> = {
  success: '[SUCCESS]',
  error: '[ERROR]',
  info: '[INFO]',
  warning: '[WARN]',
};

const logColors: Record<ToastType, string> = {
  success: 'var(--success)',
  error: 'var(--error)',
  info: 'var(--info)',
  warning: 'var(--warning)',
};

const borderColors: Record<ToastType, string> = {
  success: 'rgba(166, 227, 161, 0.2)',
  error: 'rgba(243, 139, 168, 0.2)',
  info: 'rgba(137, 220, 235, 0.2)',
  warning: 'rgba(249, 226, 175, 0.2)',
};

interface ToastItemProps {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  onDismiss: (id: string) => void;
}

function ToastItem({ id, type, title, message, onDismiss }: ToastItemProps) {
  return (
    <div
      className="font-mono text-xs px-4 py-2.5 rounded-lg border animate-slide-down max-w-sm"
      style={{
        background: 'var(--bg-surface)',
        borderColor: borderColors[type],
      }}
      role="alert"
    >
      <div className="flex items-start gap-2">
        <span style={{ color: logColors[type] }}>{logPrefix[type]}</span>
        <div className="flex-1 min-w-0">
          <span style={{ color: 'var(--text-primary)' }}>{title}</span>
          {message && (
            <span style={{ color: 'var(--text-muted)' }}> — {message}</span>
          )}
        </div>
        <button
          onClick={() => onDismiss(id)}
          className="flex-shrink-0 transition-colors"
          style={{ color: 'var(--text-muted)' }}
          aria-label="Закрыть"
        >
          ×
        </button>
      </div>
    </div>
  );
}

export default function Toast() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2">
      {toasts.map((toast) => (
        <ToastItem
          key={toast.id}
          id={toast.id}
          type={toast.type}
          title={toast.title}
          message={toast.message}
          onDismiss={dismissToast}
        />
      ))}
    </div>
  );
}
