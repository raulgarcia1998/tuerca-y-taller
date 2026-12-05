import { useState } from 'react'
import { Link } from 'react-router-dom'
import ErrorMessage from '../../components/ErrorMessage.jsx'
import { usePageTitle } from '../../components/PageTitle.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { getDashboard, resetDemo, saveDemoBaseline } from '../../lib/adminApi.js'
import { formatPrice } from '../../lib/format.js'
import { useAsync } from '../../lib/useAsync.js'

export default function AdminDashboard() {
  usePageTitle('Panel · Resumen')
  const { isDemo } = useAuth()
  const [reload, setReload] = useState(0)
  const { data, error } = useAsync(getDashboard, [reload])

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

          {!isDemo && <DemoControls onReset={() => setReload((n) => n + 1)} />}
        </>
      )}
    </>
  )
}

/* Solo para el admin real: controla a qué estado vuelve la demo cada noche. */
function DemoControls({ onReset }) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(action) {
    setBusy(true)
    setMessage('')
    try {
      setMessage(await action())
    } catch (err) {
      setMessage(`Error: ${err.message}`)
    } finally {
      setBusy(false)
    }
  }

  const save = () =>
    run(async () => {
      const count = await saveDemoBaseline()
      return `Punto de restauración guardado: ${count} productos con sus fotos.`
    })

  const reset = () => {
    if (!window.confirm('¿Restaurar ahora? Se borran los pedidos de invitados y de la demo, y el catálogo vuelve al punto guardado.')) return
    run(async () => {
      await resetDemo()
      onReset()
      return 'Tienda restaurada al punto guardado.'
    })
  }

  return (
    <section className="admin-card" aria-labelledby="demo-title">
      <h2 id="demo-title">Cuenta de demostración</h2>
      <p className="account__muted">
        Cada noche la tienda vuelve al <strong>punto de restauración</strong>: el catálogo (productos, precios, stock y
        fotos) tal y como estaba al guardarlo. Se borran los pedidos de invitados y de la demo; los de clientes
        registrados se conservan. Guarda el punto cada vez que cambies el catálogo a propósito.
      </p>
      <div className="product-form__actions">
        <button type="button" className="button button--primary" onClick={save} disabled={busy}>
          Guardar catálogo actual como punto de restauración
        </button>
        <button type="button" className="button button--secondary" onClick={reset} disabled={busy}>
          Restaurar ahora
        </button>
      </div>
      {message && (
        <p role="status" className={message.startsWith('Error') ? 'field__error' : 'summary__hint'}>
          {message}
        </p>
      )}
    </section>
  )
}
