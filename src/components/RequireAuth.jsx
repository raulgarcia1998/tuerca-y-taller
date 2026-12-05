import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

/*
  Envuelve las páginas que necesitan sesión. Sin sesión, manda a /entrar y
  recuerda a dónde iba el usuario para devolverle allí después.
  Es solo comodidad: la protección real de los datos la hace RLS.
*/
export default function RequireAuth({ children }) {
  const { loading, user } = useAuth()
  const location = useLocation()

  if (loading) return <div className="container section" aria-busy="true" />
  if (!user) return <Navigate to="/entrar" replace state={{ from: location.pathname }} />
  return children
}
