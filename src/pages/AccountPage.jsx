import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Breadcrumbs from '../components/Breadcrumbs.jsx'
import Field from '../components/Field.jsx'
import { usePageTitle } from '../components/PageTitle.jsx'
import { useAnnounce } from '../context/AnnouncerContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function AccountPage() {
  usePageTitle('Mi cuenta')
  const { user, profile, isAdmin, updateName, signOut } = useAuth()
  const announce = useAnnounce()
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function onSubmit(e) {
    e.preventDefault()
    const fullName = new FormData(e.currentTarget).get('fullName').trim()
    setSaving(true)
    setError('')
    try {
      await updateName(fullName)
      announce('Nombre guardado')
    } catch {
      setError('No se ha podido guardar. Inténtalo de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  async function onSignOut() {
    // Primero salimos de esta página: si cerráramos antes la sesión, la
    // protección de /cuenta nos mandaría a «Iniciar sesión» en vez de a la portada.
    navigate('/', { replace: true })
    await signOut()
  }

  return (
    <div className="container account">
      <Breadcrumbs items={[{ label: 'Mi cuenta' }]} />
      <h1>Hola{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}</h1>
      {isAdmin && <p className="tag">Administrador</p>}

      <div className="account__grid">
        <section className="account__card" aria-labelledby="pedidos-title">
          <h2 id="pedidos-title">Mis pedidos</h2>
          {/* TODO (paso 8): historial de pedidos. */}
          <p className="account__muted">Aquí aparecerán tus pedidos cuando el pago de prueba esté activo.</p>
        </section>

        <section className="account__card" aria-labelledby="datos-title">
          <h2 id="datos-title">Mis datos</h2>
          <p className="account__muted">
            Correo: <strong>{user.email}</strong>
          </p>
          {profile && (
            <form onSubmit={onSubmit} key={profile.full_name}>
              <Field label="Nombre" name="fullName" autoComplete="name" required maxLength={80} defaultValue={profile.full_name ?? ''} error={error} />
              <button type="submit" className="button button--secondary" disabled={saving}>
                {saving ? 'Guardando…' : 'Guardar nombre'}
              </button>
            </form>
          )}
          <hr />
          <button type="button" className="button button--link" onClick={onSignOut}>
            Cerrar sesión
          </button>
        </section>
      </div>
    </div>
  )
}
