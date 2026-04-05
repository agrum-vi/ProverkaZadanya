import { useState, useEffect } from 'react';
import { authApi } from '../api';
import type { Teacher } from '../types';
import { useToast } from '../contexts/ToastContext';

export default function ProfilePage() {
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [stats, setStats] = useState<{ assignmentCount: number; sessionCount: number; studentCount: number } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingName, setIsSavingName] = useState(false);
  const [name, setName] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const { success, error: showError } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [profileRes, statsRes] = await Promise.all([
        authApi.me(),
        authApi.getStats(),
      ]);
      setTeacher(profileRes.data.teacher);
      setName(profileRes.data.teacher.name);
      setStats(statsRes.data.stats);
    } catch {
      showError('Не удалось загрузить данные');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setIsSavingName(true);
    try {
      const res = await authApi.updateProfile({ name: name.trim() });
      setTeacher(res.data.teacher);
      success('Имя обновлено');
    } catch {
      showError('Не удалось обновить имя');
    } finally {
      setIsSavingName(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || newPassword.length < 6) return;
    setIsChangingPassword(true);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      success('Пароль изменён');
      setCurrentPassword('');
      setNewPassword('');
      setShowPasswordForm(false);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      showError(axiosErr.response?.data?.error || 'Не удалось изменить пароль');
    } finally {
      setIsChangingPassword(false);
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

  if (!teacher) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <p style={{ color: 'var(--text-secondary)' }}>Не удалось загрузить профиль</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 animate-fade-in">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <span style={{ color: 'var(--accent-primary)' }} className="font-mono text-sm">$</span>
          <h1 className="text-2xl font-bold tracking-tight font-heading" style={{ color: 'var(--text-primary)' }}>
            Профиль
          </h1>
        </div>
        <p className="text-sm font-mono" style={{ color: 'var(--text-muted)' }}>
          # настройки аккаунта
        </p>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          {[
            { label: 'Заданий', value: stats.assignmentCount, icon: '📝' },
            { label: 'Сессий', value: stats.sessionCount, icon: '⚡' },
            { label: 'Учеников', value: stats.studentCount, icon: '👥' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl p-4 border font-mono text-sm text-center"
              style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            >
              <div className="text-2xl mb-1">{stat.icon}</div>
              <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{stat.value}</div>
              <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{stat.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Profile info */}
      <div className="rounded-xl border overflow-hidden mb-6" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
        <div className="px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-secondary)' }}>
          👤 информация
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-mono mb-1.5" style={{ color: 'var(--text-muted)' }}>
              <span style={{ color: 'var(--accent-primary)' }}>&gt;</span> email
            </label>
            <div className="px-3 py-2 rounded-lg text-sm font-mono" style={{ background: 'var(--bg-secondary)', color: 'var(--text-muted)' }}>
              {teacher.email}
            </div>
          </div>

          <form onSubmit={handleSaveName}>
            <label className="block text-xs font-mono mb-1.5" style={{ color: 'var(--text-muted)' }}>
              <span style={{ color: 'var(--accent-primary)' }}>&gt;</span> имя
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field flex-1"
                placeholder="Ваше имя"
              />
              <button
                type="submit"
                disabled={isSavingName || name.trim() === teacher.name}
                className="btn-primary text-sm whitespace-nowrap disabled:opacity-50"
              >
                {isSavingName ? '...' : 'save'}
              </button>
            </div>
          </form>

          <div>
            <label className="block text-xs font-mono mb-1.5" style={{ color: 'var(--text-muted)' }}>
              <span style={{ color: 'var(--accent-primary)' }}>&gt;</span> зарегистрирован
            </label>
            <div className="px-3 py-2 rounded-lg text-sm font-mono" style={{ background: 'var(--bg-secondary)', color: 'var(--text-muted)' }}>
              {teacher.createdAt ? new Date(teacher.createdAt).toLocaleDateString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' }) : '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Password */}
      <div className="rounded-xl border overflow-hidden" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
        <div className="px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider flex items-center justify-between" style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-secondary)' }}>
          <span>🔒 безопасность</span>
          {!showPasswordForm && (
            <button
              onClick={() => setShowPasswordForm(true)}
              className="text-xs font-mono px-2 py-0.5 rounded transition-colors"
              style={{ color: 'var(--accent-primary)' }}
            >
              change_password
            </button>
          )}
        </div>

        {showPasswordForm && (
          <form onSubmit={handleChangePassword} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-mono mb-1.5" style={{ color: 'var(--text-muted)' }}>
                <span style={{ color: 'var(--accent-primary)' }}>&gt;</span> текущий пароль
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="input-field"
                placeholder="Введите текущий пароль"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-mono mb-1.5" style={{ color: 'var(--text-muted)' }}>
                <span style={{ color: 'var(--accent-primary)' }}>&gt;</span> новый пароль
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="input-field"
                placeholder="Минимум 6 символов"
                required
                minLength={6}
              />
            </div>
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={isChangingPassword || !currentPassword || newPassword.length < 6}
                className="btn-primary text-sm disabled:opacity-50"
              >
                {isChangingPassword ? 'Изменение...' : 'Изменить пароль'}
              </button>
              <button
                type="button"
                onClick={() => { setShowPasswordForm(false); setCurrentPassword(''); setNewPassword(''); }}
                className="btn-ghost text-sm"
              >
                Отмена
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
