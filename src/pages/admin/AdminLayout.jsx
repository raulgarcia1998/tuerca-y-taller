import { NavLink, Outlet } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'

const LINKS = [
  { to: '/admin', label: 'Resumen', icon: 'gauge', end: true },
  { to: '/admin/pedidos', label: 'Pedidos', icon: 'cart' },
  { to: '/admin/productos', label: 'Productos', icon: 'wrench' },
]

export default function AdminLayout() {
  return (
    <div className="container admin">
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
