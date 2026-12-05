import { Link } from 'react-router-dom'
import { formatPrice } from '../lib/format.js'
import { formatDate, getMyOrders, orderNumber, STATUS_LABELS } from '../lib/ordersApi.js'
import { useAsync } from '../lib/useAsync.js'
import ErrorMessage from './ErrorMessage.jsx'

export default function OrderList() {
  const { data: orders, loading, error } = useAsync(getMyOrders, [])

  if (error) return <ErrorMessage text="No se han podido cargar tus pedidos. Inténtalo de nuevo." />
  if (loading) return <p className="account__muted" role="status">Cargando pedidos…</p>
  if (orders.length === 0) {
    return (
      <div className="orders-empty">
        <p className="account__muted">Todavía no has hecho ningún pedido.</p>
        <Link to="/#categorias" className="button button--secondary button--small">
          Ver el catálogo
        </Link>
      </div>
    )
  }

  return (
    <ul className="orders">
      {orders.map((order) => {
        const units = order.items.reduce((sum, i) => sum + i.quantity, 0)
        return (
          <li key={order.id}>
            {/* <details>: se abre y cierra con teclado y lector de pantalla sin JavaScript extra. */}
            <details className="order">
              <summary>
                <span className="order__main">
                  <span className="order__number">Pedido {orderNumber(order.id)}</span>
                  <span className="order__meta">
                    {formatDate(order.paid_at)} · {units} {units === 1 ? 'artículo' : 'artículos'}
                  </span>
                </span>
                <span className="order__side">
                  <span className={`status status--${order.status}`}>{STATUS_LABELS[order.status]}</span>
                  <span className="order__total">{formatPrice(order.total_cents)}</span>
                </span>
              </summary>
              <ul className="order__items">
                {order.items.map((item) => (
                  <li key={item.id}>
                    <span>
                      {item.quantity} × {item.product_name}
                    </span>
                    <span>{formatPrice(item.unit_price_cents * item.quantity)}</span>
                  </li>
                ))}
                <li className="order__shipping">
                  <span>Envío</span>
                  <span>{order.shipping_cents === 0 ? 'Gratis' : formatPrice(order.shipping_cents)}</span>
                </li>
              </ul>
            </details>
          </li>
        )
      })}
    </ul>
  )
}
