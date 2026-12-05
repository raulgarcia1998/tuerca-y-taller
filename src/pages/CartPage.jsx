import { Link } from 'react-router-dom'
import Breadcrumbs from '../components/Breadcrumbs.jsx'
import ErrorMessage from '../components/ErrorMessage.jsx'
import Icon from '../components/Icon.jsx'
import ProductImage from '../components/ProductImage.jsx'
import QuantityInput from '../components/QuantityInput.jsx'
import { usePageTitle } from '../components/PageTitle.jsx'
import { useAnnounce } from '../context/AnnouncerContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { getProductsBySlugs } from '../lib/catalogApi.js'
import { formatPrice } from '../lib/format.js'
import { FREE_SHIPPING_FROM_CENTS, shippingFor } from '../lib/pricing.js'
import { useAsync } from '../lib/useAsync.js'

export default function CartPage() {
  usePageTitle('Carrito')
  const { lines, setQuantity, remove } = useCart()
  const announce = useAnnounce()
  const slugs = lines.map((l) => l.slug)
  const { data: products, error } = useAsync(() => getProductsBySlugs(slugs), [slugs.join(',')])

  if (lines.length === 0) {
    return (
      <div className="container section empty-state">
        <h1>Tu carrito está vacío</h1>
        <p>Busca lo que necesitas o empieza por una categoría.</p>
        <Link to="/#categorias" className="button button--primary">
          Ver categorías
        </Link>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container section">
        <h1>Carrito</h1>
        <ErrorMessage text="No se ha podido cargar el carrito. Tus productos siguen guardados: inténtalo de nuevo." />
      </div>
    )
  }
  if (!products) return <div className="container section" aria-busy="true" />

  // Unimos cada línea del carrito con su producto. Si un producto ya no existe, se ignora.
  const items = lines
    .map((line) => ({ ...line, product: products.find((p) => p.slug === line.slug) }))
    .filter((item) => item.product)
    .map((item) => ({ ...item, quantity: Math.min(item.quantity, item.product.stock) }))

  const subtotal = items.reduce((sum, i) => sum + i.product.priceCents * i.quantity, 0)
  const shipping = shippingFor(subtotal)
  const missingForFree = FREE_SHIPPING_FROM_CENTS - subtotal

  function onRemove(product) {
    remove(product.slug)
    announce(`${product.name} eliminado del carrito`)
  }

  return (
    <div className="container cart">
      <Breadcrumbs items={[{ label: 'Carrito' }]} />
      <h1>Carrito</h1>

      <div className="cart__layout">
        <ul className="cart__lines" aria-label="Productos del carrito">
          {items.map(({ product, quantity }) => (
            <li key={product.slug} className="cart-line">
              <ProductImage product={product} className="cart-line__image" />
              <div className="cart-line__info">
                <p className="cart-line__brand">{product.brand}</p>
                <h2 className="cart-line__name">
                  <Link to={`/producto/${product.slug}`}>{product.name}</Link>
                </h2>
                <p className="cart-line__unit">{formatPrice(product.priceCents)} / unidad</p>
                {product.stock === 0 ? (
                  <p className="stock stock--out">Agotado: quítalo para continuar</p>
                ) : (
                  quantity < lines.find((l) => l.slug === product.slug).quantity && (
                    <p className="stock stock--low">Solo quedan {product.stock}: hemos ajustado la cantidad</p>
                  )
                )}
              </div>
              <div className="cart-line__actions">
                {product.stock > 0 && (
                  <QuantityInput
                    value={quantity}
                    max={product.stock}
                    productName={product.name}
                    onChange={(n) => setQuantity(product.slug, n, product.stock)}
                  />
                )}
                <p className="cart-line__total">{formatPrice(product.priceCents * quantity)}</p>
                <button type="button" className="button button--link cart-line__remove" onClick={() => onRemove(product)}>
                  <Icon name="trash" size={18} />
                  Eliminar<span className="visually-hidden"> {product.name}</span>
                </button>
              </div>
            </li>
          ))}
        </ul>

        <aside className="summary" aria-labelledby="resumen-title">
          <h2 id="resumen-title">Resumen</h2>
          <dl>
            <div>
              <dt>Subtotal</dt>
              <dd>{formatPrice(subtotal)}</dd>
            </div>
            <div>
              <dt>Envío</dt>
              <dd>{shipping === 0 ? 'Gratis' : formatPrice(shipping)}</dd>
            </div>
            <div className="summary__total">
              <dt>Total (IVA incl.)</dt>
              <dd>{formatPrice(subtotal + shipping)}</dd>
            </div>
          </dl>
          {missingForFree > 0 && subtotal > 0 && (
            <p className="summary__hint">Añade {formatPrice(missingForFree)} más y el envío es gratis.</p>
          )}
          {/* TODO (paso 7): conectar con Stripe Checkout en modo de prueba. */}
          <button type="button" className="button button--primary button--block" disabled aria-describedby="pago-nota">
            Ir al pago
          </button>
          <p id="pago-nota" className="summary__note">
            <Icon name="info" size={18} />
            El pago de prueba con Stripe aún no está activo en esta versión.
          </p>
        </aside>
      </div>
    </div>
  )
}
