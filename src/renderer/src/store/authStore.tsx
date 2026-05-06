import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import type { SFSessionInfo } from '../env.d'

interface AuthCtx {
  session:    SFSessionInfo | null
  setSession: (s: SFSessionInfo | null) => void
  loading:    boolean
}

const AuthContext = createContext<AuthCtx>({ session: null, setSession: () => {}, loading: true })

export function AuthProvider({ children }: { children: ReactNode }): JSX.Element {
  const [session, setSession] = useState<SFSessionInfo | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    window.api.auth.getSession().then((res) => {
      setSession(res.hasSession && res.session ? res.session : null)
      setLoading(false)
    })
  }, [])

  return <AuthContext.Provider value={{ session, setSession, loading }}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthCtx { return useContext(AuthContext) }
