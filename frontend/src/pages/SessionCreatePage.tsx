import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { sessionsApi, assignmentsApi } from '../api';
import type { Assignment } from '../types';
import { useToast } from '../contexts/ToastContext';

export default function SessionCreatePage() {
  const navigate = useNavigate();
  const { success, error: showError } = useToast();

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [selectedAssignmentIds, setSelectedAssignmentIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');
  const [outputLines, setOutputLines] = useState<string[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const assignmentsRes = await assignmentsApi.getAll();
      setAssignments(assignmentsRes.data.assignments);
    } catch {
      setError('Не удалось загрузить задания');
      showError('Не удалось загрузить задания');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleAssignment = (id: string) => {
    setSelectedAssignmentIds((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  };

  const addLine = (line: string) => {
    setOutputLines((prev) => [...prev, line]);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedAssignmentIds.length === 0) {
      setError('Выберите хотя бы одно задание');
      return;
    }

    setIsCreating(true);
    setError('');
    setOutputLines([]);
    try {
      addLine('$ python3 start_session.py');
      await new Promise((r) => setTimeout(r, 300));
      addLine(`[INFO] Загрузка ${selectedAssignmentIds.length} заданий...`);
      await new Promise((r) => setTimeout(r, 400));
      addLine(`[INFO] Создание сессии...`);
      await new Promise((r) => setTimeout(r, 500));

      const res = await sessionsApi.create({
        assignmentIds: selectedAssignmentIds,
      });

      addLine(`[SUCCESS] Сессия создана: /${res.data.session.slug}`);
      await navigator.clipboard.writeText(res.data.fullUrl);
      addLine(`[INFO] Ссылка скопирована в буфер обмена`);
      addLine('');
      addLine(`Готово! Отправьте ссылку ученикам.`);

      success('Сессия создана');
      setTimeout(() => navigate('/dashboard'), 1500);
    } catch {
      addLine('[ERROR] Не удалось создать сессию');
      setError('Не удалось создать сессию');
      showError('Не удалось создать сессию');
    } finally {
      setIsCreating(false);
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
          <span style={{ color: 'var(--success)' }} className="font-mono text-sm">$</span>
          <h1 className="text-2xl font-bold tracking-tight font-heading" style={{ color: 'var(--text-primary)' }}>Начать сессию</h1>
        </div>
        <p className="text-sm font-mono" style={{ color: 'var(--text-muted)' }}># выберите задания для сессии</p>
      </div>

      {error && (
        <div
          className="px-4 py-3 rounded-lg mb-6 flex items-center gap-2 animate-slide-down font-mono text-sm"
          style={{
            background: 'rgba(243, 139, 168, 0.08)',
            border: '1px solid rgba(243, 139, 168, 0.15)',
            color: 'var(--error)',
          }}
          role="alert"
        >
          <span>[ERROR]</span>
          {error}
        </div>
      )}

      {assignments.length === 0 ? (
        <div
          className="rounded-lg p-8 text-center font-mono"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >
          <div className="text-sm mb-2" style={{ color: 'var(--error)' }}>Error: no assignments found</div>
          <div className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}># сначала создайте хотя бы одно задание</div>
          <button onClick={() => navigate('/assignments/new')} className="btn-primary text-sm">
            new_assignment()
          </button>
        </div>
      ) : (
        <form onSubmit={handleCreate} className="space-y-4">
          {/* Assignment selection as file tree */}
          <div
            className="rounded-lg overflow-hidden"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-secondary)' }}>
              📂 доступные_задания/ — выберите файлы
            </div>
            <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {assignments.map((a) => {
                const isSelected = selectedAssignmentIds.includes(a.id);
                return (
                  <label
                    key={a.id}
                    className="flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors"
                    style={{
                      background: isSelected ? 'rgba(250,179,135,0.06)' : 'transparent',
                    }}
                    onMouseEnter={(e) => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)'; }}
                    onMouseLeave={(e) => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleAssignment(a.id)}
                      className="w-4 h-4 rounded"
                      style={{ accentColor: 'var(--accent-primary)' }}
                    />
                    <svg className="w-4 h-4 flex-shrink-0" style={{ color: isSelected ? 'var(--accent-primary)' : 'var(--text-muted)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                    </svg>
                    <div className="flex-1 min-w-0">
                      <span className="font-mono text-sm" style={{ color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                        {a.title.toLowerCase().replace(/\s+/g, '_')}.py
                      </span>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {a.description}
                      </p>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded" style={{ background: 'rgba(249,226,175,0.1)', color: 'var(--warning)' }}>
                      {a.timeLimitMin > 0 ? `${a.timeLimitMin}m` : '∞'}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {selectedAssignmentIds.length > 0 && (
            <div className="text-xs font-mono" style={{ color: 'var(--accent-primary)' }}>
              → выбрано файлов: {selectedAssignmentIds.length}
            </div>
          )}

          {/* Terminal output */}
          {outputLines.length > 0 && (
            <div
              className="rounded-lg p-4 font-mono text-xs"
              style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-subtle)' }}
            >
              {outputLines.map((line, i) => (
                <div key={i} style={{
                  color: line.startsWith('[SUCCESS]') ? 'var(--success)'
                    : line.startsWith('[ERROR]') ? 'var(--error)'
                    : line.startsWith('[INFO]') ? 'var(--info)'
                    : line.startsWith('$') ? 'var(--accent-primary)'
                    : 'var(--text-secondary)',
                }}>
                  {line}
                </div>
              ))}
            </div>
          )}

          {/* Submit */}
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={isCreating || selectedAssignmentIds.length === 0}
              className="btn-primary text-sm"
            >
              {isCreating ? 'Запуск...' : '▶ start_session()'}
            </button>
            <button type="button" onClick={() => navigate(-1)} className="btn-ghost text-sm">
              Отмена
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
