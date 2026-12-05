import { Button, Hint, Logo, Panel } from '@nocturne/ui'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { isSupabaseConfigured, supabase } from '@/shared/lib/supabase'

export function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!isSupabaseConfigured) {
      setMessage('Supabase не настроен: скопируйте .env.example в .env и укажите ключи проекта.')
      return
    }
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) {
      setMessage(error.message)
      return
    }
    navigate('/app')
  }

  return (
    <>
      <div className="amb" aria-hidden="true" />
      <header className="hd">
        <div className="wrap">
          <Link to="/">
            <Logo />
          </Link>
        </div>
      </header>
      <main className="wrap pad">
        <div className="auth">
          <Panel title="Вход в студию" subtitle="email + пароль">
            <form className="stack" onSubmit={onSubmit}>
              <div>
                <label className="fl" htmlFor="login-email">
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  autoComplete="email"
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="fl" htmlFor="login-password">
                  Пароль
                </label>
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  autoComplete="current-password"
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" disabled={busy}>
                {busy ? 'Проверяем…' : 'Войти'}
              </Button>
              {message !== null && <Hint tone="warn">{message}</Hint>}
            </form>
          </Panel>
          <p className="sm" style={{ marginTop: 14 }}>
            <Link to="/app">Продолжить в локальном режиме →</Link>
          </p>
        </div>
      </main>
    </>
  )
}
