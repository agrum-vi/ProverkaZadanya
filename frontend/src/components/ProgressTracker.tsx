interface ProgressTrackerProps {
  completed: number;
  total: number;
}

export default function ProgressTracker({
  completed,
  total,
}: ProgressTrackerProps) {
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="flex items-center gap-3">
      {/* Progress bar */}
      <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-elevated)' }}>
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{
            width: `${percentage}%`,
            background: 'var(--accent-primary)',
          }}
        />
      </div>

      {/* Label */}
      <span className="text-xs font-mono whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
        {completed}/{total}
      </span>
    </div>
  );
}
