import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './store/authStore'
import Sidebar           from './components/layout/Sidebar'
import TitleBar          from './components/layout/TitleBar'
import Login             from './pages/Login'
import Dashboard         from './pages/Dashboard'
import ObjectExplorer    from './pages/ObjectExplorer'
import MetadataExplorer  from './pages/MetadataExplorer'
import SoqlPlayground    from './pages/SoqlPlayground'
import ApexLogs          from './pages/ApexLogs'

function AppShell(): JSX.Element {
  const { session, loading, setSession } = useAuth()

  if (loading) return (
    <div className="h-screen w-screen bg-sf-bg flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-sf-blue border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="h-screen w-screen flex flex-col bg-sf-bg overflow-hidden">
      <TitleBar />
      {!session ? (
        <Login onLoggedIn={setSession} />
      ) : (
        <div className="flex flex-1 overflow-hidden">
          <Sidebar session={session} onLogout={() => setSession(null)} />
          <main className="flex-1 overflow-hidden bg-sf-bg">
            <Routes>
              <Route path="/"         element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard"element={<Dashboard session={session} />} />
              <Route path="/objects"  element={<ObjectExplorer />} />
              <Route path="/metadata" element={<MetadataExplorer />} />
              <Route path="/soql"     element={<SoqlPlayground />} />
              <Route path="/logs"     element={<ApexLogs />} />
              <Route path="*"         element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </main>
        </div>
      )}
    </div>
  )
}

export default function App(): JSX.Element {
  return (
    <HashRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </HashRouter>
  )
}
