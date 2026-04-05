import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { assignmentsApi } from '../api';
import { useToast } from '../contexts/ToastContext';

export default function CreateAssignmentPage() {
  const navigate = useNavigate();
  const { success, error: showError } = useToast();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [starterCode, setStarterCode] = useState('');
  const [timeLimitMin, setTimeLimitMin] = useState('0');
  const [expectedOutput, setExpectedOutput] = useState('');
  const [testInput, setTestInput] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    setIsCreating(true);
    setError('');
    try {
      await assignmentsApi.create({
        title: title.trim(),
        description: description.trim(),
        starterCode: starterCode || undefined,
        timeLimitMin: parseInt(timeLimitMin, 10) || 0,
        expectedOutput: expectedOutput || undefined,
        testInput: testInput || undefined,
      });
      success(`«${title.trim()}» создано`);
      navigate('/assignments');
    } catch {
      setError('Не удалось создать задание');
      showError('Не удалось создать задание');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 animate-fade-in">
      {/* IDE Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-mono group mb-2"
          style={{ color: 'var(--text-muted)' }}
        >
          <svg className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          cd ..
        </button>
        <div className="flex items-center gap-2">
          <span style={{ color: 'var(--accent-primary)' }} className="font-mono text-sm">$</span>
          <h1 className="text-2xl font-bold tracking-tight font-heading" style={{ color: 'var(--text-primary)' }}>Создать задание</h1>
        </div>
        <p className="text-sm font-mono" style={{ color: 'var(--text-muted)' }}># заполните информацию о задании</p>
      </div>

      {error && (
        <div
          className="px-4 py-3 rounded-lg mb-6 flex items-center gap-2 animate-slide-down font-mono text-sm"
          style={{ background: 'rgba(243,139,168,0.08)', border: '1px solid rgba(243,139,168,0.15)', color: 'var(--error)' }}
          role="alert"
        >
          <span>[ERROR]</span>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-xs font-mono mb-1.5" style={{ color: 'var(--text-muted)' }}>
            <span style={{ color: 'var(--accent-primary)' }}>&gt;</span> title <span style={{ color: 'var(--error)' }}>*</span>
          </label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="input-field" placeholder="Циклы и списки" required />
        </div>

        <div>
          <label className="block text-xs font-mono mb-1.5" style={{ color: 'var(--text-muted)' }}>
            <span style={{ color: 'var(--accent-primary)' }}>&gt;</span> description <span style={{ color: 'var(--error)' }}>*</span>
          </label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5} className="input-field resize-none" placeholder="Опишите условие задания..." required />
        </div>

        <div>
          <label className="block text-xs font-mono mb-1.5" style={{ color: 'var(--text-muted)' }}>
            <span style={{ color: 'var(--accent-primary)' }}>&gt;</span> time_limit_min
          </label>
          <input type="number" value={timeLimitMin} onChange={(e) => setTimeLimitMin(e.target.value)} min="0" className="input-field w-32" placeholder="0" />
          <p className="text-xs mt-1 font-mono" style={{ color: 'var(--text-muted)' }}># 0 = без ограничения</p>
        </div>

        <div>
          <label className="block text-xs font-mono mb-1.5" style={{ color: 'var(--text-muted)' }}>
            <span style={{ color: 'var(--accent-primary)' }}>&gt;</span> starter_code
          </label>
          <textarea value={starterCode} onChange={(e) => setStarterCode(e.target.value)} rows={6} className="input-field resize-none font-mono text-sm" placeholder="# Напишите стартовый код..." />
        </div>

        <div>
          <label className="block text-xs font-mono mb-1.5" style={{ color: 'var(--text-muted)' }}>
            <span style={{ color: 'var(--accent-primary)' }}>&gt;</span> expected_output
          </label>
          <textarea value={expectedOutput} onChange={(e) => setExpectedOutput(e.target.value)} rows={3} className="input-field resize-none font-mono text-sm" placeholder="Ожидаемый вывод..." />
          <p className="text-xs mt-1 font-mono" style={{ color: 'var(--text-muted)' }}># для автопроверки кода учеников</p>
        </div>

        <div>
          <label className="block text-xs font-mono mb-1.5" style={{ color: 'var(--text-muted)' }}>
            <span style={{ color: 'var(--accent-primary)' }}>&gt;</span> test_input
          </label>
          <textarea value={testInput} onChange={(e) => setTestInput(e.target.value)} rows={3} className="input-field resize-none font-mono text-sm" placeholder="Входные данные..." />
          <p className="text-xs mt-1 font-mono" style={{ color: 'var(--text-muted)' }}># данные для stdin</p>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button type="submit" disabled={isCreating} className="btn-primary text-sm">
            {isCreating ? 'Создаём...' : '+ create()'}
          </button>
          <button type="button" onClick={() => navigate(-1)} className="btn-ghost text-sm">
            Отмена
          </button>
        </div>
      </form>
    </div>
  );
}
