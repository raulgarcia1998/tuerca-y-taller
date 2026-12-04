import { Link } from 'react-router-dom'
import { formatPrice } from '../lib/format.js'
import AddToCartButton from './AddToCartButton.jsx'
import ProductImage from './ProductImage.jsx'
import StockStatus from './StockStatus.jsx'

/* Toda la tarjeta es clicable gracias a un ::after en el enlace del título,
   pero el botón de añadir queda por encima y funciona por separado. */
export default function ProductCard({ product, headingLevel = 3 }) {
  const Heading = `h${headingLevel}`
  return (
    <article className="product-card">
      <ProductImage product={product} />
      <div className="product-card__body">
        <p className="product-card__brand">{product.brand}</p>
        <Heading className="product-card__name">
          <Link to={`/producto/${product.slug}`}>{product.name}</Link>
        </Heading>
        <p className="product-card__price">{formatPrice(product.priceCents)}</p>
        <StockStatus stock={product.stock} />
        <AddToCartButton product={product} compact className="product-card__button" />
      </div>
    </article>
  )
}
