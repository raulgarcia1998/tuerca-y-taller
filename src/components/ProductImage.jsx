/*
  Imagen provisional de producto: un dibujo con el icono de la categoría.
  TODO: cuando elijamos las fotos (Unsplash/Pexels), este componente pasará a
  pintar un <picture> con AVIF/WebP, width/height explícitos y srcset.
  Las pantallas no tendrán que cambiar porque ya usan este componente.
*/
import Icon from './Icon.jsx'
import { categories } from '../data/catalog.js'

export default function ProductImage({ product, index = 0, className = '' }) {
  const image = product.images[index] ?? product.images[0]
  const icon = categories.find((c) => c.slug === product.category)?.icon ?? 'wrench'

  return (
    <div className={`product-image ${className}`} data-view={index % 3} role="img" aria-label={image.alt}>
      <Icon name={icon} size={64} className="product-image__icon" />
      <span className="product-image__label" aria-hidden="true">
        Imagen provisional
      </span>
    </div>
  )
}
