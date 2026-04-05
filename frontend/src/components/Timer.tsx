import { useState, useEffect, useCallback } from 'react';

interface TimerProps {
  minutes: number;
  onExpire: () => void;
  isActive: boolean;
}

export default function Timer({ minutes, onExpire, isActive }: TimerProps) {
  const [timeLeft, setTimeLeft] = useState(minutes * 60);

  const formatTime = useCallback((seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }, []);

  useEffect(() => {
    setTimeLeft(minutes * 60);
  }, [minutes]);

  useEffect(() => {
    if (!isActive || timeLeft <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onExpire();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isActive, onExpire]);

  const isWarning = timeLeft <= 60;
  const isCritical = timeLeft <= 10;

  const timerColor = isCritical
    ? 'var(--error)'
    : isWarning
    ? 'var(--warning)'
    : 'var(--success)';

  const timerBg = isCritical
    ? 'rgba(243, 139, 168, 0.1)'
    : isWarning
    ? 'rgba(249, 226, 175, 0.1)'
    : 'rgba(166, 227, 161, 0.08)';

  const timerBorder = isCritical
    ? 'rgba(243, 139, 168, 0.2)'
    : isWarning
    ? 'rgba(249, 226, 175, 0.2)'
    : 'rgba(166, 227, 161, 0.15)';

  return (
    <div
      className={`
        flex items-center gap-2.5 px-4 py-2 rounded-xl font-mono text-lg font-bold
        transition-all duration-300
        ${isCritical ? 'animate-pulse' : ''}
      `}
      style={{
        color: timerColor,
        background: timerBg,
        border: `1px solid ${timerBorder}`,
      }}
      role="timer"
      aria-label={`Time remaining: ${formatTime(timeLeft)}`}
    >
      <span style={{ color: timerColor }}>{formatTime(timeLeft)}</span>
    </div>
  );
}
