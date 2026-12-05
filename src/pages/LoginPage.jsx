import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import Field from '../components/Field.jsx'
import { usePageTitle } from '../components/PageTitle.jsx'
import { authErrorMessage, useAuth } from '../context/AuthContext.jsx'

export default function LoginPage() {
  usePageTitle('Iniciar sesión')
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const from = location.state?.from ?? '/cuenta'

  if (user) return <Navigate to={from} replace />

  async function onSubmit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setError('')
    setSending(true)
    try {
      await signIn({ email: form.get('email').trim(), password: form.get('password') })
      navigate(from, { replace: true })
    } catch (err) {
      setError(authErrorMessage(err))
      setSending(false)
    }
  }

  return (
    <div className="container auth">
      <div className="auth__card">
        <h1>Iniciar sesión</h1>
        <p className="auth__intro">Entra para ver tus pedidos.</p>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <form onSubmit={onSubmit} noValidate={false}>
          <Field label="Correo electrónico" name="email" type="email" autoComplete="email" required />
          <Field label="Contraseña" name="password" type="password" autoComplete="current-password" required />
          <button type="submit" className="button button--primary button--block" disabled={sending}>
            {sending ? 'Entrando…' : 'Entrar'}
          </button>
        </form>

        <p className="auth__switch">
          ¿No tienes cuenta?{' '}
          <Link to="/registro" state={location.state}>
            Crear una cuenta
          </Link>
        </p>
      </div>
    </div>
  )
}
