import { useQuery } from '@tanstack/react-query'
import { useAuthStore, api } from '../store/auth'
import { BookOpen, Users, FileText, CheckSquare, Clock, AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'

interface DashboardData {
  total_groups?: number
  total_assignments?: number
  total_students?: number
  total_submissions?: number
  graded?: number
  pending_review?: number
  late?: number
  recent_submissions?: Array<{
    id: string
    student_name: string
    assignment_title: string
    status: string
    grade: number | null
    submitted_at: string | null
  }>
}

export default function DashboardPage() {
  const { user } = useAuthStore()
  const isTeacher = user?.role === 'teacher'

  const { data: dashboardData } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const response = await api.get('/analytics/dashboard')
      return response.data as DashboardData
    },
    enabled: isTeacher,
  })

  if (isTeacher) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">Дашборд учителя</h1>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={Users}
            label="Группы"
            value={dashboardData?.total_groups || 0}
            color="blue"
          />
          <StatCard
            icon={BookOpen}
            label="Задания"
            value={dashboardData?.total_assignments || 0}
            color="green"
          />
          <StatCard
            icon={FileText}
            label="Студенты"
            value={dashboardData?.total_students || 0}
            color="purple"
          />
          <StatCard
            icon={CheckSquare}
            label="Всего работ"
            value={dashboardData?.total_submissions || 0}
            color="orange"
          />
        </div>

        {/* Pending & Late */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-4">
              <Clock className="text-yellow-500" size={24} />
              <h3 className="font-semibold text-gray-900">Ожидают проверки</h3>
            </div>
            <p className="text-3xl font-bold text-yellow-600">
              {dashboardData?.pending_review || 0}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="text-red-500" size={24} />
              <h3 className="font-semibold text-gray-900">Просроченные</h3>
            </div>
            <p className="text-3xl font-bold text-red-600">
              {dashboardData?.late || 0}
            </p>
          </div>
        </div>

        {/* Recent submissions */}
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900">Последние работы</h3>
          </div>
          <div className="divide-y divide-gray-200">
            {dashboardData?.recent_submissions?.length === 0 ? (
              <p className="p-6 text-center text-gray-500">Пока нет работ</p>
            ) : (
              dashboardData?.recent_submissions?.map((sub) => (
                <div key={sub.id} className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">{sub.student_name}</p>
                    <p className="text-sm text-gray-500">{sub.assignment_title}</p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                        sub.status === 'graded'
                          ? 'bg-green-100 text-green-800'
                          : sub.status === 'submitted'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {sub.status === 'graded'
                        ? 'Оценено'
                        : sub.status === 'submitted'
                        ? 'Отправлено'
                        : sub.status}
                    </span>
                    {sub.grade !== null && (
                      <p className="text-sm font-medium text-gray-900 mt-1">
                        {sub.grade}/100
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    )
  }

  // Student dashboard
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Мои задания</h1>
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <p className="text-gray-500">
          Перейдите в раздел «Задания» чтобы увидеть доступные задания.
        </p>
        <Link
          to="/assignments"
          className="inline-block mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          К заданиям
        </Link>
      </div>
    </div>
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: any
  label: string
  value: number
  color: string
}) {
  const colors: Record<string, string> = {
    blue: 'text-blue-600 bg-blue-50',
    green: 'text-green-600 bg-green-50',
    purple: 'text-purple-600 bg-purple-50',
    orange: 'text-orange-600 bg-orange-50',
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className={`inline-flex p-3 rounded-lg ${colors[color]}`}>
        <Icon size={24} />
      </div>
      <p className="mt-3 text-sm text-gray-500">{label}</p>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
    </div>
  )
}