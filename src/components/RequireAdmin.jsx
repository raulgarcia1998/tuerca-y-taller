import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import NotFoundPage from '../pages/NotFoundPage.jsx'

/*
  Solo deja ver el panel a administradores. Es comodidad para la interfaz:
  la seguridad real está en la base de datos (un no-admin no podría leer ni
  cambiar nada aunque forzara esta pantalla).
*/
export default function RequireAdmin({ children }) {
  const { loading, user, profile, isAdmin } = useAuth()
  const location = useLocation()

  if (loading || (user && !profile)) return <div className="container section" aria-busy="true" />
  if (!user) return <Navigate to="/entrar" replace state={{ from: location.pathname }} />
  if (!isAdmin) return <NotFoundPage title="Acceso restringido" text="Esta zona es solo para administradores." />
  return children
}
