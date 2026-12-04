import { useCart } from '../context/CartContext.jsx'
import { useAnnounce } from '../context/AnnouncerContext.jsx'
import Icon from './Icon.jsx'

export default function AddToCartButton({ product, quantity = 1, className = '', compact = false }) {
  const { add, quantityOf } = useCart()
  const announce = useAnnounce()
  const inCart = quantityOf(product.slug)
  const soldOut = product.stock <= 0
  const atLimit = !soldOut && inCart >= product.stock

  function onClick() {
    const added = Math.min(quantity, product.stock - inCart)
    add(product.slug, added, product.stock)
    announce(`${product.name}: ${added === 1 ? 'añadido' : `${added} unidades añadidas`} al carrito`)
  }

  const label = soldOut ? 'Agotado' : atLimit ? 'Ya tienes todo el stock' : 'Añadir al carrito'

  return (
    <button
      type="button"
      className={`button button--primary ${className}`}
      onClick={onClick}
      disabled={soldOut || atLimit}
    >
      {!soldOut && !atLimit && <Icon name="cart" size={20} />}
      <span>
        {label}
        {/* En las tarjetas, el lector de pantalla oye también el nombre del producto.
            Va detrás del texto visible para que el control por voz («pulsa Añadir al carrito») funcione. */}
        {compact && <span className="visually-hidden">: {product.name}</span>}
      </span>
    </button>
  )
}
