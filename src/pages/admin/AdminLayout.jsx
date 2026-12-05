import { NavLink, Outlet } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

const LINKS = [
  { to: '/admin', label: 'Resumen', icon: 'gauge', end: true },
  { to: '/admin/pedidos', label: 'Pedidos', icon: 'cart' },
  { to: '/admin/productos', label: 'Productos', icon: 'wrench' },
]

export default function AdminLayout() {
  const { isDemo } = useAuth()
  return (
    <div className="container admin">
      {isDemo && (
        <p className="demo-notice">
          <Icon name="info" size={20} />
          <span>
            <strong>Cuenta de demostración.</strong> Puedes crear, editar y borrar lo que quieras: cada noche la tienda
            vuelve a su estado original. Los correos de los clientes aparecen ocultos y no se pueden subir fotos nuevas.
          </span>
        </p>
      )}
      <div className="admin__top">
        <p className="eyebrow">Panel de administración</p>
        <nav aria-label="Panel de administración">
          <ul className="admin__nav">
            {LINKS.map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} end={l.end}>
                  <Icon name={l.icon} size={20} />
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <Outlet />
    </div>
  )
}
