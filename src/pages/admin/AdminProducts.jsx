import { useState } from 'react'
import { Link } from 'react-router-dom'
import ErrorMessage from '../../components/ErrorMessage.jsx'
import { usePageTitle } from '../../components/PageTitle.jsx'
import { normalize } from '../../lib/catalogApi.js'
import { listAllProducts } from '../../lib/adminApi.js'
import { formatPrice } from '../../lib/format.js'
import { useAsync } from '../../lib/useAsync.js'

export default function AdminProducts() {
  usePageTitle('Panel · Productos')
  const { data: products, error } = useAsync(listAllProducts, [])
  const [q, setQ] = useState('')

  const words = normalize(q).split(/\s+/).filter(Boolean)
  const visible = products?.filter((p) => words.every((w) => normalize(`${p.name} ${p.brand} ${p.slug}`).includes(w)))

  return (
    <>
      <div className="admin__title-row">
        <h1>Productos</h1>
        <Link to="/admin/productos/nuevo" className="button button--primary">
          Nuevo producto
        </Link>
      </div>

      <div className="field admin__search">
        <label htmlFor="admin-q">Buscar en el catálogo</label>
        <div className="field__control">
          <input id="admin-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nombre, marca…" />
        </div>
      </div>

      {error && <ErrorMessage text="No se han podido cargar los productos." />}
      {visible && (
        <div className="table-wrap" role="region" aria-label="Lista de productos" tabIndex={0}>
          <table className="admin-table">
            <caption className="visually-hidden">
              {visible.length} productos. La columna Producto enlaza a su edición.
            </caption>
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col">Categoría</th>
                <th scope="col" className="num">
                  Precio
                </th>
                <th scope="col" className="num">
                  Stock
                </th>
                <th scope="col">Estado</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => (
                <tr key={p.id}>
                  <th scope="row">
                    <Link to={`/admin/productos/${p.id}`}>{p.name}</Link>
                    <span className="admin-table__sub">{p.brand}</span>
                  </th>
                  <td>{p.category?.name}</td>
                  <td className="num">{formatPrice(p.price_cents)}</td>
                  <td className={`num ${p.stock === 0 ? 'is-out' : p.stock <= 5 ? 'is-low' : ''}`}>{p.stock}</td>
                  <td>
                    {p.active ? 'Visible' : <span className="status status--pendiente">Oculto</span>}
                    {p.featured && <span className="admin-table__sub">Destacado</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
