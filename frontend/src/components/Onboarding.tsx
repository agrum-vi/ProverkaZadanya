import { useState, useEffect } from 'react';

interface OnboardingProps {
  onComplete: () => void;
}

const steps = [
  {
    step: 1,
    icon: (
      <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
    title: 'Создайте задание',
    description: 'Напишите условие, добавьте стартовый код и установите таймер — если нужно.',
  },
  {
    step: 2,
    icon: (
      <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
    title: 'Начните сессию',
    description: 'Выберите задания и нажмите «Начать сессию» — система создаст уникальную ссылку.',
  },
  {
    step: 3,
    icon: (
      <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 103.316 6.632m-3.316-6.632a3 3 0 10-3.316 6.632M7 12h10" />
      </svg>
    ),
    title: 'Отправьте ссылку ученикам',
    description: 'Ученики перейдут по ссылке, введут имя и начнут писать код. Регистрация не нужна!',
  },
  {
    step: 4,
    icon: (
      <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
      </svg>
    ),
    title: 'Проверьте и оцените',
    description: 'Просматривайте работы учеников, ставьте оценки и оставляйте комментарии. Античит покажет подозрительную активность.',
  },
];

export default function Onboarding({ onComplete }: OnboardingProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const dismissed = localStorage.getItem('onboardingDismissed');
    if (dismissed) {
      onComplete();
    }
  }, [onComplete]);

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      handleComplete();
    }
  };

  const handleComplete = () => {
    setIsVisible(false);
    localStorage.setItem('onboardingDismissed', 'true');
    setTimeout(onComplete, 300);
  };

  const handleSkip = () => {
    handleComplete();
  };

  if (!isVisible) return null;

  const step = steps[currentStep];

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center px-4 animate-fade-in">
      {/* Backdrop */}
      <div
        className="absolute inset-0"
        style={{ background: 'rgba(0, 0, 0, 0.6)' }}
        onClick={handleSkip}
      />

      {/* Modal */}
      <div
        className="relative w-full max-w-lg rounded-2xl overflow-hidden animate-scale-in"
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-lg)',
        }}
      >
        {/* Progress bar */}
        <div className="h-1" style={{ background: 'var(--bg-elevated)' }}>
          <div
            className="h-full transition-all duration-500 ease-out"
            style={{
              width: `${((currentStep + 1) / steps.length) * 100}%`,
              background: 'var(--accent-primary)',
            }}
          />
        </div>

        <div className="p-8">
          {/* Step indicator */}
          <div className="flex items-center justify-between mb-6">
            <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
              Шаг {currentStep + 1} из {steps.length}
            </span>
            <button
              onClick={handleSkip}
              className="text-xs transition-colors"
              style={{ color: 'var(--text-muted)' }}
              onMouseEnter={(e) => { (e.target as HTMLElement).style.color = 'var(--text-secondary)'; }}
              onMouseLeave={(e) => { (e.target as HTMLElement).style.color = 'var(--text-muted)'; }}
            >
              Пропустить
            </button>
          </div>

          {/* Icon */}
          <div
            className="flex items-center justify-center w-16 h-16 rounded-xl mx-auto mb-6"
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--accent-primary)',
            }}
          >
            {step.icon}
          </div>

          {/* Content */}
          <h2 className="text-2xl font-bold text-center mb-3 font-heading" style={{ color: 'var(--text-primary)' }}>
            {step.title}
          </h2>
          <p className="text-center leading-relaxed mb-8" style={{ color: 'var(--text-secondary)' }}>
            {step.description}
          </p>

          {/* Navigation */}
          <div className="flex items-center justify-between gap-3">
            {/* Dots */}
            <div className="flex items-center gap-1.5">
              {steps.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentStep(i)}
                  className="h-2 rounded-full transition-all duration-300"
                  style={{
                    width: i === currentStep ? '1.5rem' : '0.5rem',
                    background: i === currentStep ? 'var(--accent-primary)' : i < currentStep ? 'var(--accent-primary-dark)' : 'var(--bg-elevated)',
                  }}
                  aria-label={`Перейти к шагу ${i + 1}`}
                />
              ))}
            </div>

            {/* Button */}
            <button
              onClick={handleNext}
              className="btn-primary flex items-center gap-2"
            >
              {currentStep === steps.length - 1 ? (
                <>
                  Начать работу
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </>
              ) : (
                <>
                  Далее
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
