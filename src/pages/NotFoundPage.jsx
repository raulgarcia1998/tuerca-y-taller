import { Link } from 'react-router-dom'
import { usePageTitle } from '../components/PageTitle.jsx'

export default function NotFoundPage({ title = 'Página no encontrada', text = 'La dirección no existe o ha cambiado.' }) {
  usePageTitle(title)
  return (
    <div className="container section empty-state">
      <h1>{title}</h1>
      <p>{text}</p>
      <Link to="/" className="button button--primary">
        Volver al inicio
      </Link>
    </div>
  )
}
