import ProductCard from './ProductCard.jsx'

export default function ProductGrid({ products, headingLevel }) {
  return (
    <ul className="product-grid">
      {products.map((p) => (
        <li key={p.slug}>
          <ProductCard product={p} headingLevel={headingLevel} />
        </li>
      ))}
    </ul>
  )
}
