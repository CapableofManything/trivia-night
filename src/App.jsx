import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './lib/auth'
import Nav from './components/Nav'
import Toast from './components/Toast'
import LoginPage from './pages/LoginPage'
import SetupPage from './pages/SetupPage'
import GamePage from './pages/GamePage'
import ResultsPage from './pages/ResultsPage'
import JoinPage from './pages/JoinPage'
import AdminLayout from './pages/admin/AdminLayout'
import AdminQuestions from './pages/admin/AdminQuestions'
import AdminImport from './pages/admin/AdminImport'
import AdminCategories from './pages/admin/AdminCategories'
import AdminSessions from './pages/admin/AdminSessions'
import AdminRooms from './pages/admin/AdminRooms'

function RequireAuth({ children }) {
  const { user } = useAuth()
  if (user === undefined) return <div className="page"><div className="spinner" /></div>
  if (!user) return <Navigate to="/login" replace />
  return children
}

export default function App() {
  return (
    <>
      <Nav />
      <Toast />
      <Routes>
        <Route path="/" element={<SetupPage />} />
        <Route path="/game" element={<GamePage />} />
        <Route path="/results" element={<ResultsPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/join/:code" element={<JoinPage />} />

        <Route path="/admin" element={<RequireAuth><AdminLayout /></RequireAuth>}>
          <Route index element={<Navigate to="/admin/rooms" replace />} />
          <Route path="rooms" element={<AdminRooms />} />
          <Route path="questions" element={<AdminQuestions />} />
          <Route path="import" element={<AdminImport />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="sessions" element={<AdminSessions />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
