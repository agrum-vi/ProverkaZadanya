import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../store/auth'
import { getStatusLabel, getStatusColor, formatDate } from '../lib/utils'
import { CheckCircle, XCircle, Eye } from 'lucide-react'
import Editor from '@monaco-editor/react'

interface Submission {
  id: string
  assignment_id: string
  assignment_title: string
  student_id: string
  student_name: string
  code: string
  version: number
  status: string
  grade: number | null
  auto_grade: number | null
  teacher_comments: string | null
  submitted_at: string | null
}

interface Assignment {
  id: string
  title: string
}

export default function TeacherSubmissionsPage() {
  const queryClient = useQueryClient()
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null)
  const [grade, setGrade] = useState('')
  const [comment, setComment] = useState('')
  const [filters, setFilters] = useState({
    assignment_id: '',
    status_filter: '',
  })

  const { data: assignments } = useQuery({
    queryKey: ['assignments'],
    queryFn: async () => {
      const response = await api.get('/assignments')
      return response.data as Assignment[]
    },
  })

  const { data: submissionsData, isLoading } = useQuery({
    queryKey: ['teacher-submissions', filters],
    queryFn: async () => {
      const params: Record<string, string> = { page: '1', page_size: '50' }
      if (filters.assignment_id) params.assignment_id = filters.assignment_id
      if (filters.status_filter) params.status_filter = filters.status_filter
      const response = await api.get('/submissions', { params })
      return response.data
    },
  })

  const gradeMutation = useMutation({
    mutationFn: async (data: { submissionId: string; grade: number; comment: string }) => {
      await api.post(`/submissions/${data.submissionId}/grade`, {
        grade: data.grade,
        teacher_comments: data.comment,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-submissions'] })
      setSelectedSubmission(null)
      setGrade('')
      setComment('')
    },
  })

  const handleGrade = () => {
    if (selectedSubmission && grade) {
      gradeMutation.mutate({
        submissionId: selectedSubmission.id,
        grade: parseInt(grade),
        comment,
      })
    }
  }

  if (isLoading) {
    return <div className="flex items-center justify-center h-64">Загрузка...</div>
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Проверка работ</h1>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex flex-wrap gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Задание</label>
            <select
              value={filters.assignment_id}
              onChange={(e) => setFilters({ ...filters, assignment_id: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Все задания</option>
              {assignments?.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Статус</label>
            <select
              value={filters.status_filter}
              onChange={(e) => setFilters({ ...filters, status_filter: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Все статусы</option>
              <option value="submitted">Отправлено</option>
              <option value="graded">Оценено</option>
              <option value="late">Просрочено</option>
            </select>
          </div>
        </div>
      </div>

      {/* Submissions list */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Студент
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Задание
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                  Статус
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                  Авто-оценка
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                  Оценка
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                  Отправлено
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                  Действия
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {submissionsData?.submissions?.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                    Работ для проверки нет
                  </td>
                </tr>
              ) : (
                submissionsData?.submissions?.map((sub: Submission) => (
                  <tr key={sub.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                      {sub.student_name}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{sub.assignment_title}</td>
                    <td className="px-6 py-4 text-center">
                      <span
                        className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                          sub.status
                        )}`}
                      >
                        {getStatusLabel(sub.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center text-sm">
                      {sub.auto_grade !== null ? sub.auto_grade : '—'}
                    </td>
                    <td className="px-6 py-4 text-center text-sm font-bold">
                      {sub.grade !== null ? sub.grade : '—'}
                    </td>
                    <td className="px-6 py-4 text-sm text-center text-gray-500">
                      {sub.submitted_at ? formatDate(sub.submitted_at) : '—'}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => {
                          setSelectedSubmission(sub)
                          setGrade(sub.grade?.toString() || '')
                          setComment(sub.teacher_comments || '')
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                      >
                        <Eye size={14} />
                        Проверить
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Grading modal */}
      {selectedSubmission && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  {selectedSubmission.student_name} — {selectedSubmission.assignment_title}
                </h3>
                <p className="text-sm text-gray-500">
                  Версия {selectedSubmission.version} •{' '}
                  {selectedSubmission.submitted_at
                    ? formatDate(selectedSubmission.submitted_at)
                    : 'Не отправлено'}
                </p>
              </div>
              <button
                onClick={() => {
                  setSelectedSubmission(null)
                  setGrade('')
                  setComment('')
                }}
                className="p-2 text-gray-400 hover:text-gray-600"
              >
                <XCircle size={24} />
              </button>
            </div>

            <div className="p-6">
              {/* Code viewer */}
              <div className="mb-6 border border-gray-200 rounded-lg overflow-hidden">
                <Editor
                  height="300px"
                  language="python"
                  value={selectedSubmission.code}
                  theme="vs-dark"
                  options={{
                    readOnly: true,
                    minimap: { enabled: false },
                    fontSize: 13,
                    lineNumbers: 'on',
                    scrollBeyondLastLine: false,
                  }}
                />
              </div>

              {/* Grading form */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Оценка (0-100)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  {selectedSubmission.auto_grade !== null && (
                    <p className="text-sm text-gray-500 mt-1">
                      Авто-оценка: {selectedSubmission.auto_grade}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Комментарий
                  </label>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    rows={2}
                    placeholder="Напишите комментарий..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setSelectedSubmission(null)
                    setGrade('')
                    setComment('')
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Отмена
                </button>
                <button
                  onClick={handleGrade}
                  disabled={gradeMutation.isPending || !grade}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                >
                  <CheckCircle size={18} />
                  {gradeMutation.isPending ? 'Сохранение...' : 'Сохранить оценку'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}