import { useId, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ErrorMessage from '../../components/ErrorMessage.jsx'
import { usePageTitle } from '../../components/PageTitle.jsx'
import { useAnnounce } from '../../context/AnnouncerContext.jsx'
import { listOrders, updateOrderStatus } from '../../lib/adminApi.js'
import { formatPrice } from '../../lib/format.js'
import { formatDate, orderNumber, STATUS_LABELS } from '../../lib/ordersApi.js'
import { useAsync } from '../../lib/useAsync.js'

const FILTERS = [
  { value: 'pagado', label: 'Por enviar' },
  { value: 'enviado', label: 'Enviados' },
  { value: 'entregado', label: 'Entregados' },
  { value: 'cancelado', label: 'Cancelados' },
  { value: 'pendiente', label: 'Sin pagar' },
  { value: '', label: 'Todos' },
]

// Estados a los que el admin puede pasar un pedido. «Pendiente» solo lo pone el servidor.
const EDITABLE = ['pagado', 'enviado', 'entregado', 'cancelado']

export default function AdminOrders() {
  usePageTitle('Panel · Pedidos')
  const [params, setParams] = useSearchParams()
  const raw = params.get('estado')
  const status = raw === 'todos' ? '' : (raw ?? 'pagado') // '' = sin filtro
  const [reload, setReload] = useState(0)
  const { data: orders, loading, error } = useAsync(() => listOrders(status || null), [status, reload])

  return (
    <>
      <h1>Pedidos</h1>
      <div className="segmented" role="group" aria-label="Filtrar por estado">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            aria-pressed={status === f.value}
            onClick={() => setParams(f.value === 'pagado' ? {} : { estado: f.value || 'todos' }, { replace: true })}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && <ErrorMessage text="No se han podido cargar los pedidos." />}
      {loading && !orders && <p role="status">Cargando…</p>}
      {orders && (
        <>
          <p className="account__muted" role="status">
            {orders.length} {orders.length === 1 ? 'pedido' : 'pedidos'}
          </p>
          {orders.length > 0 && (
            <ul className="admin-orders">
              {orders.map((order) => (
                <AdminOrder key={order.id} order={order} onChanged={() => setReload((n) => n + 1)} />
              ))}
            </ul>
          )}
        </>
      )}
    </>
  )
}

function AdminOrder({ order, onChanged }) {
  const id = useId()
  const announce = useAnnounce()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function onStatus(e) {
    const next = e.target.value
    if (next === 'cancelado' && !window.confirm('¿Cancelar este pedido? (En la demo no se devuelve el stock.)')) {
      e.target.value = order.status
      return
    }
    setSaving(true)
    setError('')
    try {
      await updateOrderStatus(order.id, next)
      announce(`Pedido ${orderNumber(order.id)}: ${STATUS_LABELS[next]}`)
      onChanged()
    } catch {
      setError('No se ha podido cambiar el estado.')
      e.target.value = order.status
    } finally {
      setSaving(false)
    }
  }

  return (
    <li className="admin-order">
      <div className="admin-order__head">
        <div>
          <p className="admin-order__number">Pedido {orderNumber(order.id)}</p>
          <p className="admin-order__meta">
            {formatDate(order.paid_at ?? order.created_at)} · {order.email || 'sin correo'}
          </p>
        </div>
        <p className="admin-order__total">{formatPrice(order.total_cents)}</p>
        {order.status === 'pendiente' ? (
          <span className="status status--pendiente">{STATUS_LABELS.pendiente}</span>
        ) : (
          <div className="admin-order__status">
            <label htmlFor={id} className="visually-hidden">
              Estado del pedido {orderNumber(order.id)}
            </label>
            <select id={id} defaultValue={order.status} onChange={onStatus} disabled={saving}>
              {EDITABLE.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      {error && <p className="field__error">{error}</p>}
      <details className="admin-order__items">
        <summary>
          {order.items.reduce((n, i) => n + i.quantity, 0)} artículos
        </summary>
        <ul>
          {order.items.map((i) => (
            <li key={i.id}>
              <span>
                {i.quantity} × {i.product_name}
              </span>
              <span>{formatPrice(i.unit_price_cents * i.quantity)}</span>
            </li>
          ))}
        </ul>
      </details>
    </li>
  )
}
