import { Link } from 'react-router-dom'

/** items: [{ label, to }]; el último es la página actual y no lleva enlace. */
export default function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Ruta de navegación" className="breadcrumbs">
      <ol>
        <li>
          <Link to="/">Inicio</Link>
        </li>
        {items.map((item, i) =>
          i === items.length - 1 ? (
            <li key={item.label} aria-current="page">
              {item.label}
            </li>
          ) : (
            <li key={item.label}>
              <Link to={item.to}>{item.label}</Link>
            </li>
          ),
        )}
      </ol>
    </nav>
  )
}
