import { useState } from 'react'
import { useParams } from 'react-router-dom'
import AddToCartButton from '../components/AddToCartButton.jsx'
import Breadcrumbs from '../components/Breadcrumbs.jsx'
import ErrorMessage from '../components/ErrorMessage.jsx'
import Gallery from '../components/Gallery.jsx'
import ProductGrid from '../components/ProductGrid.jsx'
import QuantityInput from '../components/QuantityInput.jsx'
import StockStatus from '../components/StockStatus.jsx'
import { usePageTitle } from '../components/PageTitle.jsx'
import { useCart } from '../context/CartContext.jsx'
import { getCategory, getProduct, getRelatedProducts } from '../lib/catalogApi.js'
import { formatPrice } from '../lib/format.js'
import { FREE_SHIPPING_FROM_CENTS } from '../lib/pricing.js'
import { useAsync } from '../lib/useAsync.js'
import NotFoundPage from './NotFoundPage.jsx'

export default function ProductPage() {
  const { slug } = useParams()
  const { data, loading, error } = useAsync(async () => {
    const product = await getProduct(slug)
    if (!product) return null
    const [category, related] = await Promise.all([getCategory(product.category), getRelatedProducts(product)])
    return { product, category, related }
  }, [slug])

  usePageTitle(data?.product.name)

  if (loading && !data) return <div className="container section" aria-busy="true" />
  if (error) {
    return (
      <div className="container section">
        <ErrorMessage text="No se ha podido cargar el producto. Comprueba tu conexión e inténtalo de nuevo." />
      </div>
    )
  }
  if (!data) {
    return <NotFoundPage title="Producto no encontrado" text="Puede que ya no esté en el catálogo. Prueba con el buscador." />
  }

  // key={slug}: al pasar a otro producto, la cantidad y la galería empiezan de cero.
  return <ProductDetail key={slug} {...data} />
}

function ProductDetail({ product, category, related }) {
  const { quantityOf } = useCart()
  const available = Math.max(0, product.stock - quantityOf(product.slug))
  const [quantity, setQuantity] = useState(1)

  return (
    <div className="container">
      <Breadcrumbs
        items={[
          { label: category.name, to: `/categoria/${category.slug}` },
          { label: product.name },
        ]}
      />

      <article className="product">
        <Gallery product={product} />

        <div className="product__info">
          <p className="product__brand">{product.brand}</p>
          <h1 className="product__name">{product.name}</h1>
          <p className="product__price">{formatPrice(product.priceCents)}</p>
          <p className="product__tax">IVA incluido · Envío gratis desde {formatPrice(FREE_SHIPPING_FROM_CENTS)}</p>
          <StockStatus stock={product.stock} />

          {available > 0 && (
            <div className="product__buy">
              <QuantityInput value={Math.min(quantity, available)} onChange={setQuantity} max={available} />
              <AddToCartButton product={product} quantity={Math.min(quantity, available)} />
            </div>
          )}
          {product.stock > 0 && available === 0 && (
            <p className="product__note">Ya tienes en el carrito todas las unidades disponibles.</p>
          )}

          <h2 className="product__subtitle">Descripción</h2>
          <p>{product.description}</p>

          <h2 className="product__subtitle">Características</h2>
          <dl className="specs">
            {product.specs.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </article>

      {related.length > 0 && (
        <section className="section" aria-labelledby="relacionados-title">
          <h2 id="relacionados-title" className="section__title">
            Más en {category.name}
          </h2>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  )
}
