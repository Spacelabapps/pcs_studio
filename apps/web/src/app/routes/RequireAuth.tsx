import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { isSupabaseConfigured, supabase } from '@/shared/lib/supabase'

type AuthState = 'loading' | 'authed' | 'anon'

export function RequireAuth({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(isSupabaseConfigured ? 'loading' : 'authed')

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let cancelled = false
    void supabase.auth.getSession().then(({ data }) => {
      if (!cancelled) setState(data.session ? 'authed' : 'anon')
    })
    return () => {
      cancelled = true
    }
  }, [])

  if (state === 'loading') {
    return (
      <div className="wrap pad">
        <p className="sm">Проверка сессии…</p>
      </div>
    )
  }
  if (state === 'anon') return <Navigate to="/login" replace />
  return <>{children}</>
}
