import { Link } from 'react-router-dom'
import ErrorMessage from '../../components/ErrorMessage.jsx'
import { usePageTitle } from '../../components/PageTitle.jsx'
import { getDashboard } from '../../lib/adminApi.js'
import { formatPrice } from '../../lib/format.js'
import { useAsync } from '../../lib/useAsync.js'

export default function AdminDashboard() {
  usePageTitle('Panel · Resumen')
  const { data, error } = useAsync(getDashboard, [])

  return (
    <>
      <h1>Resumen</h1>
      {error && <ErrorMessage text="No se ha podido cargar el resumen." />}
      {data && (
        <>
          <dl className="stats">
            <div className="stat">
              <dt>Ventas</dt>
              <dd>{formatPrice(data.salesCents)}</dd>
              <p>{data.paidOrders} pedidos pagados</p>
            </div>
            <div className="stat">
              <dt>Por enviar</dt>
              <dd>{data.toShip}</dd>
              <p>
                <Link to="/admin/pedidos">Ver pedidos</Link>
              </p>
            </div>
            <div className="stat">
              <dt>Stock bajo</dt>
              <dd>{data.lowStock.length}</dd>
              <p>productos con 5 unidades o menos</p>
            </div>
          </dl>

          <section className="admin-card" aria-labelledby="stock-title">
            <h2 id="stock-title">Productos que reponer</h2>
            {data.lowStock.length === 0 ? (
              <p className="account__muted">Todos los productos tienen stock suficiente.</p>
            ) : (
              <ul className="restock">
                {data.lowStock.map((p) => (
                  <li key={p.slug}>
                    <Link to={`/admin/productos/${p.id}`}>{p.name}</Link>
                    <span className={p.stock === 0 ? 'stock stock--out' : 'stock stock--low'}>
                      {p.stock === 0 ? 'Agotado' : `${p.stock} uds.`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  )
}
