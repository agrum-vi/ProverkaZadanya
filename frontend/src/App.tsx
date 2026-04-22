import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/auth'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import AssignmentsPage from './pages/AssignmentsPage'
import AssignmentEditorPage from './pages/AssignmentEditorPage'
import SubmissionsPage from './pages/SubmissionsPage'
import GroupsPage from './pages/GroupsPage'
import AnalyticsPage from './pages/AnalyticsPage'
import TeacherSubmissionsPage from './pages/TeacherSubmissionsPage'

function App() {
  const { isAuthenticated } = useAuthStore()

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/assignments" element={<AssignmentsPage />} />
        <Route path="/assignments/:id" element={<AssignmentEditorPage />} />
        <Route path="/submissions" element={<SubmissionsPage />} />
        <Route path="/groups" element={<GroupsPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/teacher/submissions" element={<TeacherSubmissionsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}

export default App