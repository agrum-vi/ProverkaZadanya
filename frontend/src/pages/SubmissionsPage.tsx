import { useQuery } from '@tanstack/react-query'
import { useAuthStore, api } from '../store/auth'
import { Link } from 'react-router-dom'
import { getStatusLabel, getStatusColor, formatDate } from '../lib/utils'
import { FileText, Clock, CheckCircle, AlertTriangle } from 'lucide-react'

interface Submission {
  id: string
  assignment_id: string
  assignment_title: string
  code: string
  version: number
  status: string
  grade: number | null
  auto_grade: number | null
  teacher_comments: string | null
  submitted_at: string | null
  graded_at: string | null
  created_at: string
}

export default function SubmissionsPage() {
  const { user } = useAuthStore()

  const { data: submissions, isLoading } = useQuery({
    queryKey: ['my-submissions'],
    queryFn: async () => {
      const response = await api.get('/submissions/my')
      return response.data as Submission[]
    },
  })

  if (isLoading) {
    return <div className="flex items-center justify-center h-64">Загрузка...</div>
  }

  const statusIcons: Record<string, any> = {
    draft: Clock,
    submitted: FileText,
    graded: CheckCircle,
    late: AlertTriangle,
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Мои работы</h1>

      <div className="grid gap-4">
        {submissions?.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
            <FileText className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-gray-500">Вы ещё не отправляли работ</p>
            <Link
              to="/assignments"
              className="inline-block mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              К заданиям
            </Link>
          </div>
        ) : (
          submissions?.map((sub) => {
            const StatusIcon = statusIcons[sub.status] || FileText
            return (
              <div
                key={sub.id}
                className="bg-white rounded-xl border border-gray-200 p-6"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <StatusIcon
                        size={20}
                        className={
                          sub.status === 'graded'
                            ? 'text-green-500'
                            : sub.status === 'submitted'
                            ? 'text-blue-500'
                            : sub.status === 'late'
                            ? 'text-red-500'
                            : 'text-gray-400'
                        }
                      />
                      <h3 className="text-lg font-semibold text-gray-900">
                        {sub.assignment_title}
                      </h3>
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                      <span>Версия: {sub.version}</span>
                      <span>
                        Статус:{' '}
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                            sub.status
                          )}`}
                        >
                          {getStatusLabel(sub.status)}
                        </span>
                      </span>
                      {sub.submitted_at && (
                        <span>Отправлено: {formatDate(sub.submitted_at)}</span>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    {sub.grade !== null && (
                      <div>
                        <p className="text-2xl font-bold text-green-600">{sub.grade}</p>
                        <p className="text-xs text-gray-500">из 100</p>
                      </div>
                    )}
                    {sub.auto_grade !== null && sub.grade === null && (
                      <div>
                        <p className="text-lg font-medium text-blue-600">
                          Авто: {sub.auto_grade}
                        </p>
                      </div>
                    )}
                    <Link
                      to={`/assignments/${sub.assignment_id}`}
                      className="text-sm text-blue-600 hover:text-blue-700 mt-2 inline-block"
                    >
                      Открыть
                    </Link>
                  </div>
                </div>

                {sub.teacher_comments && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">Комментарий:</span>{' '}
                      {sub.teacher_comments}
                    </p>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}