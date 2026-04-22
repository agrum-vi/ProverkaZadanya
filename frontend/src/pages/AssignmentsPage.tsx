import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore, api } from '../store/auth'
import { Link } from 'react-router-dom'
import { Plus, Edit, Trash2, Clock, Users } from 'lucide-react'
import { formatDate } from '../lib/utils'

interface Assignment {
  id: string
  title: string
  description: string
  language: string
  duration_minutes: number | null
  deadline: string | null
  max_grade: number
  is_active: boolean
  creator_name: string
  group_name: string
  submission_count: number
  created_at: string
  updated_at: string
}

export default function AssignmentsPage() {
  const { user } = useAuthStore()
  const isTeacher = user?.role === 'teacher'
  const queryClient = useQueryClient()
  const [showCreateForm, setShowCreateForm] = useState(false)

  const { data: assignments, isLoading } = useQuery({
    queryKey: ['assignments'],
    queryFn: async () => {
      const response = await api.get('/assignments')
      return response.data as Assignment[]
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/assignments/${id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assignments'] })
    },
    onError: (error: any) => {
      const detail = error.response?.data?.detail || 'Не удалось удалить задание'
      alert(`Ошибка: ${detail}`)
    },
  })

  if (isLoading) {
    return <div className="flex items-center justify-center h-64">Загрузка...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Задания</h1>
        {isTeacher && (
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            <Plus size={20} />
            Создать задание
          </button>
        )}
      </div>

      {showCreateForm && <CreateAssignmentForm onClose={() => setShowCreateForm(false)} />}

      <div className="grid gap-4">
        {assignments?.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
            <p className="text-gray-500">Заданий пока нет</p>
          </div>
        ) : (
          assignments?.map((assignment) => (
            <div
              key={assignment.id}
              className="bg-white rounded-xl border border-gray-200 p-6"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {assignment.title}
                    </h3>
                    {!assignment.is_active && (
                      <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">
                        Неактивно
                      </span>
                    )}
                  </div>
                  <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                    {assignment.description}
                  </p>
                  <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                    <span className="flex items-center gap-1">
                      <Clock size={16} />
                      {assignment.duration_minutes
                        ? `${assignment.duration_minutes} мин`
                        : 'Без ограничения'}
                    </span>
                    <span>Дедлайн: {assignment.deadline ? formatDate(assignment.deadline) : 'Нет'}</span>
                    <span>Язык: {assignment.language}</span>
                    <span>Макс. балл: {assignment.max_grade}</span>
                    <span className="flex items-center gap-1">
                      <Users size={16} />
                      {assignment.group_name}
                    </span>
                    {isTeacher && (
                      <span>Сдач: {assignment.submission_count}</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {isTeacher ? (
                    <>
                      <Link
                        to={`/assignments/${assignment.id}/edit`}
                        className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded"
                      >
                        <Edit size={18} />
                      </Link>
                      <button
                        onClick={() => deleteMutation.mutate(assignment.id)}
                        className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 size={18} />
                      </button>
                    </>
                  ) : (
                    <Link
                      to={`/assignments/${assignment.id}`}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm"
                    >
                      Начать
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

function CreateAssignmentForm({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient()
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    language: 'python',
    duration_minutes: '',
    deadline: '',
    max_grade: '100',
    group_id: '',
    starter_code: '',
  })

  // Load available groups
  const { data: groups, isLoading: groupsLoading } = useQuery({
    queryKey: ['my-groups'],
    queryFn: async () => {
      const response = await api.get('/groups')
      return response.data as { id: string; name: string }[]
    },
  })

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const payload = {
        ...data,
        duration_minutes: data.duration_minutes ? parseInt(data.duration_minutes) : null,
        max_grade: parseInt(data.max_grade),
        deadline: data.deadline || null,
        test_cases: null,
      }
      const response = await api.post('/assignments', payload)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assignments'] })
      onClose()
    },
    onError: (error: any) => {
      console.error('Error creating assignment:', error)
      if (error.response?.data?.detail) {
        const detail = error.response.data.detail
        if (Array.isArray(detail)) {
          alert(`Ошибка валидации: ${detail.map((d: any) => d.msg).join(', ')}`)
        } else {
          alert(`Ошибка при создании задания: ${detail}`)
        }
      } else {
        alert('Ошибка при создании задания')
      }
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createMutation.mutate(formData)
  }

  if (groupsLoading) {
    return <div className="bg-white rounded-xl border border-gray-200 p-6">Загрузка...</div>
  }

  if (!groups || groups.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6 text-center">
        <p className="text-gray-500 mb-4">Сначала создайте группу</p>
        <button
          onClick={onClose}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          Закрыть
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">Новое задание</h3>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Название</label>
        <input
          type="text"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Описание</label>
        <textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          rows={3}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Язык</label>
          <select
            value={formData.language}
            onChange={(e) => setFormData({ ...formData, language: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="python">Python</option>
            <option value="javascript">JavaScript</option>
            <option value="java">Java</option>
            <option value="cpp">C++</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Время (мин)</label>
          <input
            type="number"
            value={formData.duration_minutes}
            onChange={(e) => setFormData({ ...formData, duration_minutes: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            placeholder="Неограничено"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Дедлайн</label>
          <input
            type="datetime-local"
            value={formData.deadline}
            onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Макс. балл</label>
          <input
            type="number"
            value={formData.max_grade}
            onChange={(e) => setFormData({ ...formData, max_grade: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Группа</label>
        <select
          value={formData.group_id}
          onChange={(e) => setFormData({ ...formData, group_id: e.target.value })}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          required
        >
          <option value="">Выберите группу</option>
          {groups?.map((group) => (
            <option key={group.id} value={group.id}>{group.name}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Начальный код</label>
        <textarea
          value={formData.starter_code}
          onChange={(e) => setFormData({ ...formData, starter_code: e.target.value })}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-mono"
          rows={3}
          placeholder="# Введите начальный код для учеников"
        />
      </div>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
        >
          Отмена
        </button>
        <button
          type="submit"
          disabled={createMutation.isPending}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
        >
          {createMutation.isPending ? 'Создание...' : 'Создать'}
        </button>
      </div>
    </form>
  )
}