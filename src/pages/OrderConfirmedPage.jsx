import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ErrorMessage from '../components/ErrorMessage.jsx'
import Icon from '../components/Icon.jsx'
import { usePageTitle } from '../components/PageTitle.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { confirmOrder } from '../lib/checkoutApi.js'
import { formatPrice } from '../lib/format.js'

/** Número de pedido corto y legible a partir del id (uuid). */
export const orderNumber = (id) => id.slice(0, 8).toUpperCase()

export default function OrderConfirmedPage() {
  const [params] = useSearchParams()
  const sessionId = params.get('session_id')
  const { user } = useAuth()
  const { clear } = useCart()
  const [state, setState] = useState({ order: null, error: '' })
  const cleared = useRef(false)

  usePageTitle(state.order?.status === 'pagado' ? 'Pedido confirmado' : 'Confirmando el pago')

  useEffect(() => {
    if (!sessionId) {
      setState({ order: null, error: 'Falta el identificador del pago.' })
      return
    }
    let active = true
    confirmOrder(sessionId)
      .then((order) => {
        if (!active) return
        setState({ order, error: '' })
        // Solo vaciamos el carrito cuando el pago está confirmado.
        if (order.status !== 'pendiente' && order.status !== 'cancelado' && !cleared.current) {
          cleared.current = true
          clear()
        }
      })
      .catch((err) => active && setState({ order: null, error: err.message }))
    return () => {
      active = false
    }
  }, [sessionId, clear])

  const { order, error } = state

  if (error) {
    return (
      <div className="container section">
        <h1>No hemos podido confirmar el pedido</h1>
        <ErrorMessage text={error} />
        <Link to="/carrito">Volver al carrito</Link>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="container section" aria-busy="true">
        <p role="status">Confirmando el pago…</p>
      </div>
    )
  }

  if (order.status === 'pendiente') {
    return (
      <div className="container section">
        <h1>Estamos confirmando tu pago</h1>
        <p>Stripe aún no nos ha confirmado el pago. Suele tardar unos segundos.</p>
        <button type="button" className="button button--primary" onClick={() => window.location.reload()}>
          Comprobar de nuevo
        </button>
      </div>
    )
  }

  return (
    <div className="container confirmed">
      <div className="confirmed__header">
        <span className="confirmed__icon">
          <Icon name="check" size={28} />
        </span>
        <div>
          <h1>¡Gracias! Pedido confirmado</h1>
          <p>
            Pedido <strong>{orderNumber(order.id)}</strong>
            {order.email && (
              <>
                {' '}· {order.email}
              </>
            )}
          </p>
        </div>
      </div>

      <p className="confirmed__demo">
        <Icon name="info" size={18} />
        Es un pedido de demostración: no se ha cobrado nada ni se enviará ningún paquete.
      </p>

      <section className="summary confirmed__summary" aria-labelledby="detalle-title">
        <h2 id="detalle-title">Detalle del pedido</h2>
        <ul className="confirmed__lines">
          {order.items.map((item) => (
            <li key={item.product_name}>
              <span>
                {item.quantity} × {item.product_name}
              </span>
              <span>{formatPrice(item.unit_price_cents * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl>
          <div>
            <dt>Subtotal</dt>
            <dd>{formatPrice(order.subtotal_cents)}</dd>
          </div>
          <div>
            <dt>Envío</dt>
            <dd>{order.shipping_cents === 0 ? 'Gratis' : formatPrice(order.shipping_cents)}</dd>
          </div>
          <div className="summary__total">
            <dt>Total pagado</dt>
            <dd>{formatPrice(order.total_cents)}</dd>
          </div>
        </dl>
      </section>

      <div className="confirmed__actions">
        {user ? (
          <Link to="/cuenta" className="button button--primary">
            Ver mis pedidos
          </Link>
        ) : (
          <Link to="/registro" className="button button--primary">
            Crear una cuenta para próximos pedidos
          </Link>
        )}
        <Link to="/" className="button button--secondary">
          Seguir comprando
        </Link>
      </div>
    </div>
  )
}
