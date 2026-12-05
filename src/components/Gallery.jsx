import { useState } from 'react'
import ProductImage from './ProductImage.jsx'

export default function Gallery({ product }) {
  const [current, setCurrent] = useState(0)
  const total = product.images.length

  return (
    <div className="gallery">
      <ProductImage product={product} index={current} className="gallery__main" eager sizes="(min-width: 900px) 50vw, 100vw" />
      {total > 1 && (
        <ul className="gallery__thumbs" aria-label="Imágenes del producto">
          {product.images.map((image, i) => (
            <li key={image.alt}>
              <button
                type="button"
                className="gallery__thumb"
                aria-label={`Ver imagen ${i + 1} de ${total}: ${image.alt}`}
                aria-pressed={i === current}
                onClick={() => setCurrent(i)}
              >
                <ProductImage product={product} index={i} sizes="88px" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
