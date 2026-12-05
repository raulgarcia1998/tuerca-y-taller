/*
  Imagen de producto. Si el producto tiene fotos en Supabase Storage, pinta la
  foto con su tamaño explícito (evita saltos al cargar). Si no, un dibujo
  provisional con el icono de la categoría.
*/
import Icon from './Icon.jsx'
import { supabase } from '../lib/supabase.js'
import { IMAGE_SIZES, smallPath } from '../lib/images.js'

export default function ProductImage({ product, index = 0, className = '', eager = false, sizes = '(min-width: 900px) 25vw, 50vw' }) {
  const image = product.images[index] ?? product.images[0]

  if (image.path) {
    const url = (path) => supabase.storage.from('productos').getPublicUrl(path).data.publicUrl
    return (
      <img
        className={`product-image ${className}`}
        src={url(smallPath(image.path))}
        srcSet={`${url(smallPath(image.path))} ${IMAGE_SIZES.small}w, ${url(image.path)} ${IMAGE_SIZES.large}w`}
        sizes={sizes}
        alt={image.alt}
        width={image.width}
        height={image.height}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
      />
    )
  }

  return (
    <div className={`product-image ${className}`} data-view={index % 3} role="img" aria-label={image.alt}>
      <Icon name={product.categoryIcon ?? 'wrench'} size={64} className="product-image__icon" />
      <span className="product-image__label" aria-hidden="true">
        Imagen provisional
      </span>
    </div>
  )
}
