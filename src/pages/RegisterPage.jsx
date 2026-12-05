import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import Field from '../components/Field.jsx'
import { usePageTitle } from '../components/PageTitle.jsx'
import { authErrorMessage, useAuth } from '../context/AuthContext.jsx'

const MIN_PASSWORD = 8

export default function RegisterPage() {
  usePageTitle('Crear cuenta')
  const { user, signUp } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [sending, setSending] = useState(false)
  const [checkEmail, setCheckEmail] = useState(false)
  const from = location.state?.from ?? '/cuenta'

  if (user) return <Navigate to={from} replace />

  async function onSubmit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const password = form.get('password')
    setError('')
    if (password.length < MIN_PASSWORD) {
      setPasswordError(`Tiene que tener al menos ${MIN_PASSWORD} caracteres.`)
      e.currentTarget.elements.password.focus()
      return
    }
    setPasswordError('')
    setSending(true)
    try {
      const { needsConfirmation } = await signUp({
        fullName: form.get('fullName').trim(),
        email: form.get('email').trim(),
        password,
      })
      if (needsConfirmation) setCheckEmail(true)
      else navigate(from, { replace: true })
    } catch (err) {
      setError(authErrorMessage(err))
    } finally {
      setSending(false)
    }
  }

  if (checkEmail) {
    return (
      <div className="container auth">
        <div className="auth__card" role="status">
          <h1>Revisa tu correo</h1>
          <p>Te hemos enviado un enlace para confirmar la cuenta. Después podrás iniciar sesión.</p>
          <Link to="/entrar" className="button button--primary button--block">
            Ir a iniciar sesión
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="container auth">
      <div className="auth__card">
        <h1>Crear cuenta</h1>
        <p className="auth__intro">Para guardar tus pedidos y consultar su estado.</p>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <form onSubmit={onSubmit}>
          <Field label="Nombre" name="fullName" autoComplete="name" required maxLength={80} />
          <Field label="Correo electrónico" name="email" type="email" autoComplete="email" required />
          <Field
            label="Contraseña"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={MIN_PASSWORD}
            hint={`Al menos ${MIN_PASSWORD} caracteres.`}
            error={passwordError}
          />
          <p className="auth__note">
            Es una tienda de demostración: puedes usar un correo inventado. No te enviaremos nada.
          </p>
          <button type="submit" className="button button--primary button--block" disabled={sending}>
            {sending ? 'Creando cuenta…' : 'Crear cuenta'}
          </button>
        </form>

        <p className="auth__switch">
          ¿Ya tienes cuenta?{' '}
          <Link to="/entrar" state={location.state}>
            Iniciar sesión
          </Link>
        </p>
      </div>
    </div>
  )
}
