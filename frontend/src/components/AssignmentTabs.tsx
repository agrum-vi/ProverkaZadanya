import type { AssignmentInSession } from '../types';

interface AssignmentTabsProps {
  assignments: AssignmentInSession[];
  activeIndex: number;
  onSelect: (index: number) => void;
  submittedIds: Set<string>;
}

export default function AssignmentTabs({
  assignments,
  activeIndex,
  onSelect,
  submittedIds,
}: AssignmentTabsProps) {
  return (
    <nav className="flex flex-col gap-0.5" aria-label="Задания сессии">
      {assignments.map((a, i) => {
        const isActive = i === activeIndex;
        const isSubmitted = submittedIds.has(a.id);
        return (
          <button
            key={a.id}
            onClick={() => onSelect(i)}
            className="flex items-center gap-2 px-3 py-2 text-left text-sm transition-all duration-150 rounded-md"
            style={{
              background: isActive ? 'var(--bg-surface)' : 'transparent',
              color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
              borderLeft: isActive ? '2px solid var(--accent-primary)' : '2px solid transparent',
            }}
            aria-current={isActive ? 'step' : undefined}
          >
            {/* Order number */}
            <span
              className="flex-shrink-0 w-5 h-5 rounded flex items-center justify-center text-xs font-mono"
              style={{
                background: isActive ? 'var(--bg-elevated)' : 'transparent',
                color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
              }}
            >
              {i + 1}
            </span>

            {/* Title */}
            <span className="flex-1 truncate font-medium text-xs">{a.title}</span>

            {/* Submitted checkmark */}
            {isSubmitted && (
              <svg
                className="w-3.5 h-3.5 flex-shrink-0"
                style={{ color: 'var(--success)' }}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            )}
          </button>
        );
      })}
    </nav>
  );
}
