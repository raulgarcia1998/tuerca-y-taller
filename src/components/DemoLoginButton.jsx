import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Icon from './Icon.jsx'

/* Entra en la cuenta de administrador de demostración y abre el panel. */
export default function DemoLoginButton({ className = 'button button--secondary' }) {
  const { signInAsDemo } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function onClick() {
    setBusy(true)
    setError('')
    try {
      await signInAsDemo()
      navigate('/admin')
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={onClick} disabled={busy}>
        <Icon name="gauge" size={20} />
        {busy ? 'Entrando…' : 'Entrar como administrador (demo)'}
      </button>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </>
  )
}
