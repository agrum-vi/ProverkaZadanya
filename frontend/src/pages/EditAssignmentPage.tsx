import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { assignmentsApi } from '../api';
import { useToast } from '../contexts/ToastContext';

export default function EditAssignmentPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success, error: showError } = useToast();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [starterCode, setStarterCode] = useState('');
  const [timeLimitMin, setTimeLimitMin] = useState('0');
  const [expectedOutput, setExpectedOutput] = useState('');
  const [testInput, setTestInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadAssignment();
  }, [id]);

  const loadAssignment = async () => {
    if (!id) return;
    try {
      const res = await assignmentsApi.getById(id);
      const a = res.data.assignment;
      setTitle(a.title);
      setDescription(a.description);
      setStarterCode(a.starterCode || '');
      setTimeLimitMin(String(a.timeLimitMin));
      setExpectedOutput(a.expectedOutput || '');
      setTestInput(a.testInput || '');
    } catch {
      setError('Не удалось загрузить задание');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !title.trim() || !description.trim()) return;

    setIsSaving(true);
    setError('');
    try {
      await assignmentsApi.update(id, {
        title: title.trim(),
        description: description.trim(),
        starterCode: starterCode || undefined,
        timeLimitMin: parseInt(timeLimitMin, 10) || 0,
        expectedOutput: expectedOutput || undefined,
        testInput: testInput || undefined,
      });
      success(`«${title.trim()}» обновлено`);
      navigate(`/assignments/${id}`);
    } catch {
      setError('Не удалось обновить задание');
      showError('Не удалось обновить задание');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="relative">
          <div className="w-12 h-12 rounded-full border-2 border-border-subtle" />
          <div className="absolute inset-0 w-12 h-12 rounded-full border-2 border-transparent border-t-peach animate-spin" />
        </div>
      </div>
    );
  }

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
          <h1 className="text-2xl font-bold tracking-tight font-heading" style={{ color: 'var(--text-primary)' }}>Редактировать задание</h1>
        </div>
        <p className="text-sm font-mono" style={{ color: 'var(--text-muted)' }}># измените параметры задания</p>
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
          <button type="submit" disabled={isSaving} className="btn-primary text-sm">
            {isSaving ? 'Сохранение...' : '💾 save()'}
          </button>
          <button type="button" onClick={() => navigate(-1)} className="btn-ghost text-sm">
            Отмена
          </button>
        </div>
      </form>
    </div>
  );
}
