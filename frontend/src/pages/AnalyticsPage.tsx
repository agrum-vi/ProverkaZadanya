import { useQuery } from '@tanstack/react-query'
import { useAuthStore, api } from '../store/auth'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { Download, TrendingUp, Users, Award } from 'lucide-react'

interface AnalyticsData {
  group_id: string
  group_name: string
  student_count: number
  assignment_count: number
  total_submissions: number
  graded: number
  submitted: number
  late: number
  average_grade: number
  students: Array<{
    id: string
    name: string
    email: string
    total_submissions: number
    graded: number
    average_grade: number | null
  }>
}

export default function AnalyticsPage() {
  const { user } = useAuthStore()

  const { data: groups } = useQuery({
    queryKey: ['groups'],
    queryFn: async () => {
      const response = await api.get('/groups')
      return response.data
    },
  })

  const { data: analytics } = useQuery({
    queryKey: ['analytics', groups?.[0]?.id],
    queryFn: async () => {
      if (!groups?.[0]?.id) return null
      const response = await api.get(`/analytics/class/${groups[0].id}`)
      return response.data as AnalyticsData
    },
    enabled: !!groups?.[0]?.id,
  })

  const handleExportCSV = async () => {
    const response = await api.get('/analytics/export/csv', { responseType: 'blob' })
    const blob = new Blob([response.data], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'report.csv'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const pieData = analytics
    ? [
        { name: 'Оценено', value: analytics.graded, color: '#22c55e' },
        { name: 'Отправлено', value: analytics.submitted, color: '#3b82f6' },
        { name: 'Просрочено', value: analytics.late, color: '#ef4444' },
      ]
    : []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Аналитика</h1>
        <button
          onClick={handleExportCSV}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
        >
          <Download size={18} />
          Экспорт CSV
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <SummaryCard
          icon={Users}
          label="Студентов"
          value={analytics?.student_count || 0}
          color="blue"
        />
        <SummaryCard
          icon={TrendingUp}
          label="Заданий"
          value={analytics?.assignment_count || 0}
          color="green"
        />
        <SummaryCard
          icon={Award}
          label="Средний балл"
          value={analytics?.average_grade || 0}
          color="purple"
        />
        <SummaryCard
          icon={TrendingUp}
          label="Всего работ"
          value={analytics?.total_submissions || 0}
          color="orange"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie chart */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Статус работ</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-4 text-sm">
            {pieData.map((item) => (
              <div key={item.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span>{item.name}: {item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bar chart */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Оценки студентов</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart
              data={analytics?.students?.filter((s) => s.average_grade !== null) || []}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="average_grade" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Students table */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="font-semibold text-gray-900">Детализация по студентам</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Студент
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Email
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                  Работ сдано
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                  Оценено
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                  Средний балл
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {analytics?.students?.map((student) => (
                <tr key={student.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    {student.name}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">{student.email}</td>
                  <td className="px-6 py-4 text-sm text-center text-gray-900">
                    {student.total_submissions}
                  </td>
                  <td className="px-6 py-4 text-sm text-center text-gray-900">
                    {student.graded}
                  </td>
                  <td className="px-6 py-4 text-sm text-center">
                    {student.average_grade !== null ? (
                      <span
                        className={`font-bold ${
                          student.average_grade >= 80
                            ? 'text-green-600'
                            : student.average_grade >= 60
                            ? 'text-yellow-600'
                            : 'text-red-600'
                        }`}
                      >
                        {student.average_grade.toFixed(1)}
                      </span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {analytics?.students?.length === 0 && (
            <p className="p-6 text-center text-gray-500">Нет данных</p>
          )}
        </div>
      </div>
    </div>
  )
}

function SummaryCard({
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