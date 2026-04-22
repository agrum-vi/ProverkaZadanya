import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore, api } from '../store/auth'
import Editor from '@monaco-editor/react'
import { Save, Send, Clock, AlertTriangle, CheckCircle, Play } from 'lucide-react'
import { getStatusLabel, getStatusColor } from '../lib/utils'

interface Assignment {
  id: string
  title: string
  description: string
  language: string
  starter_code: string | null
  duration_minutes: number | null
  deadline: string | null
  max_grade: number
}

interface Submission {
  id: string
  code: string
  version: number
  status: string
  grade: number | null
  auto_grade: number | null
  teacher_comments: string | null
  started_at: string | null
  submitted_at: string | null
  extended_deadline: string | null
}

export default function AssignmentEditorPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuthStore()
  const queryClient = useQueryClient()
  const isTeacher = user?.role === 'teacher'

  const [code, setCode] = useState('')
  const [timeLeft, setTimeLeft] = useState<number | null>(null)
  const [tabSwitches, setTabSwitches] = useState(0)
  const [analyticsData, setAnalyticsData] = useState<any>({
    tab_switches: [],
    typing_pauses: [],
    copy_paste_events: 0,
    total_edit_time_seconds: 0,
  })
  const [executionResult, setExecutionResult] = useState<{ output: string; error: string | null } | null>(null)

  // Загружаем задание
  const { data: assignment } = useQuery({
    queryKey: ['assignment', id],
    queryFn: async () => {
      const response = await api.get(`/assignments/${id}`)
      return response.data as Assignment
    },
  })

  // Загружаем работу (не пытаемся загрузить если её ещё нет)
  const { data: submission, isError: isSubmissionError } = useQuery({
    queryKey: ['submission', id],
    queryFn: async () => {
      const response = await api.get(`/submissions/assignment/${id}`)
      return response.data as Submission
    },
    enabled: !isTeacher,
    retry: false,
    refetchOnWindowFocus: false,
  })

  // Автосохранение
  const autoSaveMutation = useMutation({
    mutationFn: async (data: { code: string; submissionId: string }) => {
      await api.patch(`/submissions/${data.submissionId}`, {
        code: data.code,
        analytics_data: analyticsData,
      })
    },
  })

  // Отправка работы
  const submitMutation = useMutation({
    mutationFn: async (submissionId: string) => {
      await api.post(`/submissions/${submissionId}/submit`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['submission', id] })
    },
  })

  // Выполнение кода
  const executeMutation = useMutation({
    mutationFn: async (codeData: string) => {
      const response = await api.post(`/execute`, {
        code: codeData,
        language: 'python',
      })
      return response.data
    },
    onSuccess: (data) => {
      setExecutionResult(data)
    },
    onError: (error: any) => {
      setExecutionResult({ output: '', error: 'Ошибка выполнения' })
    },
  })

  // Начать выполнение
  const startMutation = useMutation({
    mutationFn: async (assignmentId: string) => {
      const response = await api.post(`/assignments/${assignmentId}/start`)
      return response.data
    },
    onSuccess: () => {
      // Invalidate submission query to refetch the new submission
      queryClient.invalidateQueries({ queryKey: ['submission', id] })
      if (assignment?.duration_minutes) {
        setTimeLeft(assignment.duration_minutes * 60)
      }
    },
    onError: (error: any) => {
      console.error('Error starting assignment:', error)
      const detail = error.response?.data?.detail
      if (detail) {
        alert(`Ошибка: ${detail}`)
      } else {
        alert('Ошибка при начале выполнения задания')
      }
    },
  })

  // Инициализация кода
  useEffect(() => {
    if (submission) {
      setCode(submission.code)
    } else if (assignment?.starter_code) {
      setCode(assignment.starter_code)
    }
  }, [submission, assignment])

  // Таймер
  useEffect(() => {
    if (timeLeft === null) return

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null || prev <= 0) {
          clearInterval(timer)
          if (submission?.id) {
            submitMutation.mutate(submission.id)
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [timeLeft, submission?.id])

  // Детекция переключения вкладок
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setTabSwitches((prev) => prev + 1)
        setAnalyticsData((prev: any) => ({
          ...prev,
          tab_switches: [
            ...prev.tab_switches,
            { timestamp: new Date().toISOString(), duration: 0 },
          ],
        }))
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [])

  // Автосохранение каждые 5 секунд
  useEffect(() => {
    if (!submission?.id || isTeacher) return

    const interval = setInterval(() => {
      if (code !== submission.code) {
        autoSaveMutation.mutate({ code, submissionId: submission.id })
      }
    }, 5000)

    return () => clearInterval(interval)
  }, [code, submission?.id, submission?.code, isTeacher])

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const handleStart = () => {
    if (id) {
      startMutation.mutate(id)
    }
  }

  const handleSubmit = () => {
    if (submission?.id) {
      submitMutation.mutate(submission.id)
    }
  }

  const handleSave = () => {
    if (submission?.id) {
      autoSaveMutation.mutate({ code, submissionId: submission.id })
    }
  }

  if (isTeacher) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">
          {assignment?.title || 'Задание'}
        </h1>
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <p className="text-gray-600 whitespace-pre-wrap">{assignment?.description}</p>
        </div>
      </div>
    )
  }

  // Показываем кнопку "Начать" если submission не найден (ошибка 404 или нет данных)
  const shouldShowStartButton = !isTeacher && (!submission || isSubmissionError) && !startMutation.isPending

  if (shouldShowStartButton) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">{assignment?.title || 'Задание'}</h1>
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <p className="text-gray-600 mb-4 whitespace-pre-wrap">{assignment?.description || 'Загрузка...'}</p>
          <div className="flex gap-4 text-sm text-gray-500 mb-6">
            <span>Язык: {assignment?.language || 'python'}</span>
            <span>
              Время:{' '}
              {assignment?.duration_minutes ? `${assignment.duration_minutes} мин` : 'Без ограничения'}
            </span>
            <span>Макс. балл: {assignment?.max_grade || 100}</span>
          </div>
          {assignment?.deadline && (
            <p className="text-sm text-gray-500 mb-4">
              Дедлайн: {new Date(assignment.deadline).toLocaleString('ru-RU')}
            </p>
          )}
          <button
            onClick={handleStart}
            disabled={startMutation.isPending}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50"
          >
            {startMutation.isPending ? 'Начинаем...' : 'Начать выполнение'}
          </button>
          {startMutation.isError && (
            <p className="mt-4 text-red-600 text-sm">
              {startMutation.error instanceof Error ? startMutation.error.message : 'Ошибка при начале выполнения'}
            </p>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between bg-white rounded-xl border border-gray-200 p-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">{assignment?.title}</h2>
          {submission && (
            <span
              className={`inline-block px-2 py-1 rounded-full text-xs font-medium mt-1 ${getStatusColor(
                submission.status
              )}`}
            >
              {getStatusLabel(submission.status)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-4">
          {timeLeft !== null && (
            <div
              className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
                timeLeft < 60 ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'
              }`}
            >
              <Clock size={18} />
              <span className="font-mono font-bold">{formatTime(timeLeft)}</span>
            </div>
          )}

          {tabSwitches > 0 && (
            <div className="flex items-center gap-2 px-3 py-2 bg-yellow-100 text-yellow-700 rounded-lg">
              <AlertTriangle size={16} />
              <span className="text-sm">Переключений: {tabSwitches}</span>
            </div>
          )}

          {!submission?.submitted_at && submission?.status !== 'graded' && (
            <>
              <button
                onClick={handleSave}
                disabled={autoSaveMutation.isPending}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition disabled:opacity-50"
              >
                <Save size={18} />
                Сохранить
              </button>
              <button
                onClick={() => executeMutation.mutate(code)}
                disabled={executeMutation.isPending}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
              >
                <Play size={18} />
                {executeMutation.isPending ? 'Выполняем...' : 'Выполнить'}
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitMutation.isPending}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50"
              >
                <Send size={18} />
                Отправить
              </button>
            </>
          )}

          {submission && submission.grade !== null && (
            <div className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 rounded-lg">
              <CheckCircle size={18} />
              <span className="font-bold">Оценка: {submission.grade}/{assignment?.max_grade}</span>
            </div>
          )}
        </div>
      </div>

      {/* Editor */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <Editor
          height="600px"
          language={assignment?.language || 'python'}
          value={code}
          onChange={(value) => setCode(value || '')}
          theme="vs-dark"
          options={{
            minimap: { enabled: true },
            fontSize: 14,
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 4,
            wordWrap: 'on',
          }}
        />
      </div>

      {/* Execution Result */}
      {executionResult && (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-900 mb-2">Результат выполнения:</h3>
          {executionResult.output && (
            <pre className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto text-sm font-mono">
              {executionResult.output}
            </pre>
          )}
          {executionResult.error && (
            <pre className="bg-gray-900 text-red-400 p-4 rounded-lg overflow-x-auto text-sm font-mono">
              {executionResult.error}
            </pre>
          )}
          {!executionResult.output && !executionResult.error && (
            <p className="text-gray-500">Нет вывода</p>
          )}
        </div>
      )}

      {/* Comments */}
      {submission?.teacher_comments && (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-900 mb-2">Комментарий учителя:</h3>
          <p className="text-gray-600">{submission.teacher_comments}</p>
        </div>
      )}
    </div>
  )
}