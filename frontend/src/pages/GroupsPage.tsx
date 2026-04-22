import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore, api } from '../store/auth'
import { Plus, Users, Trash2, UserPlus } from 'lucide-react'
import { formatDate } from '../lib/utils'

interface Group {
  id: string
  name: string
  description: string | null
  teacher_id: string
  teacher_name: string | null
  student_count: number
  created_at: string
}

interface Student {
  id: string
  email: string
  full_name: string
  created_at: string
}

export default function GroupsPage() {
  const { user } = useAuthStore()
  const queryClient = useQueryClient()
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null)
  const [showAddStudent, setShowAddStudent] = useState(false)

  const { data: groups, isLoading } = useQuery({
    queryKey: ['groups'],
    queryFn: async () => {
      const response = await api.get('/groups')
      return response.data as Group[]
    },
  })

  const { data: students } = useQuery({
    queryKey: ['group-students', selectedGroup],
    queryFn: async () => {
      if (!selectedGroup) return []
      const response = await api.get(`/groups/${selectedGroup}/students`)
      return response.data as Student[]
    },
    enabled: !!selectedGroup,
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/groups/${id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] })
      setSelectedGroup(null)
    },
    onError: (error: any) => {
      const detail = error.response?.data?.detail || 'Не удалось удалить группу'
      alert(`Ошибка: ${detail}`)
    },
  })

  if (isLoading) {
    return <div className="flex items-center justify-center h-64">Загрузка...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Группы</h1>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <Plus size={20} />
          Создать группу
        </button>
      </div>

      {showCreateForm && <CreateGroupForm onClose={() => setShowCreateForm(false)} />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Groups list */}
        <div className="space-y-4">
          {groups?.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
              <Users className="mx-auto text-gray-400 mb-4" size={48} />
              <p className="text-gray-500">Групп пока нет</p>
            </div>
          ) : (
            groups?.map((group) => (
              <div
                key={group.id}
                className={`bg-white rounded-xl border-2 p-4 cursor-pointer transition ${
                  selectedGroup === group.id
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setSelectedGroup(group.id)}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900">{group.name}</h3>
                    {group.description && (
                      <p className="text-sm text-gray-500 mt-1">{group.description}</p>
                    )}
                    <div className="flex gap-4 text-sm text-gray-500 mt-2">
                      <span className="flex items-center gap-1">
                        <Users size={14} />
                        {group.student_count} учеников
                      </span>
                      <span>Создана: {formatDate(group.created_at)}</span>
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      if (confirm('Удалить группу?')) {
                        deleteMutation.mutate(group.id)
                      }
                    }}
                    className="p-2 text-gray-400 hover:text-red-500"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Students list */}
        <div className="bg-white rounded-xl border border-gray-200">
          {selectedGroup ? (
            <>
              <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">Ученики</h3>
                <button
                  onClick={() => setShowAddStudent(!showAddStudent)}
                  className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  <UserPlus size={16} />
                  Добавить
                </button>
              </div>

              {showAddStudent && (
                <div className="p-4 border-b border-gray-200">
                  <AddStudentForm
                    groupId={selectedGroup}
                    onClose={() => setShowAddStudent(false)}
                  />
                </div>
              )}

              <div className="divide-y divide-gray-200">
                {students?.length === 0 ? (
                  <p className="p-4 text-center text-gray-500">В группе пока нет учеников</p>
                ) : (
                  students?.map((student) => (
                    <div key={student.id} className="p-4 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900">{student.full_name}</p>
                        <p className="text-sm text-gray-500">{student.email}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            <div className="p-8 text-center text-gray-500">
              Выберите группу чтобы увидеть учеников
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function CreateGroupForm({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient()
  const [formData, setFormData] = useState({ name: '', description: '' })

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      console.log('Sending group payload:', data)
      const response = await api.post('/groups', data)
      console.log('Group response:', response.data)
      return response.data
    },
    onSuccess: () => {
      console.log('Group created successfully')
      queryClient.invalidateQueries({ queryKey: ['groups'] })
      onClose()
    },
    onError: (error: any) => {
      console.error('Error creating group:', error)
      if (error.response) {
        console.error('Response data:', error.response.data)
        console.error('Response status:', error.response.status)
        alert(`Ошибка при создании группы: ${error.response.data.detail || error.response.statusText}`)
      } else {
        alert('Ошибка при создании группы. Проверьте консоль.')
      }
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createMutation.mutate(formData)
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">Новая группа</h3>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Название</label>
        <input
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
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
          rows={2}
        />
      </div>
      <div className="flex justify-end gap-3">
        <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
          Отмена
        </button>
        <button type="submit" disabled={createMutation.isPending} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
          {createMutation.isPending ? 'Создание...' : 'Создать'}
        </button>
      </div>
    </form>
  )
}

function AddStudentForm({ groupId, onClose }: { groupId: string; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [formData, setFormData] = useState({ email: '', full_name: '', password: '' })

  const addMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      await api.post(`/groups/${groupId}/add-student`, data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['group-students', groupId] })
      queryClient.invalidateQueries({ queryKey: ['groups'] })
      onClose()
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    addMutation.mutate(formData)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <h4 className="font-medium text-gray-900">Добавить ученика</h4>
      <input
        type="email"
        placeholder="Email"
        value={formData.email}
        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
        required
      />
      <input
        type="text"
        placeholder="ФИО"
        value={formData.full_name}
        onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
        required
      />
      <input
        type="password"
        placeholder="Пароль"
        value={formData.password}
        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
        required
      />
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className="px-3 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50">
          Отмена
        </button>
        <button type="submit" disabled={addMutation.isPending} className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50">
          {addMutation.isPending ? 'Добавление...' : 'Добавить'}
        </button>
      </div>
    </form>
  )
}