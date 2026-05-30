import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './hooks/useAuth'
import Home from './pages/Home'
import Game from './pages/Game'
import Lobby from './pages/Lobby'

function AppRoutes() {
  const { authReady, error } = useAuth()

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <p className="text-lg text-red-600">{error}</p>
      </main>
    )
  }

  if (!authReady) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <p className="text-lg text-neutral-500">جاري الاتصال...</p>
      </main>
    )
  }

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/lobby/:code" element={<Lobby />} />
      <Route path="/game/:code" element={<Game />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}
