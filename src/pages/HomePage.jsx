import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import ProductGrid from '../components/ProductGrid.jsx'
import { usePageTitle } from '../components/PageTitle.jsx'
import { getCategories, getFeaturedProducts } from '../lib/catalogApi.js'
import { useAsync } from '../lib/useAsync.js'
import ErrorMessage from '../components/ErrorMessage.jsx'
import DemoLoginButton from '../components/DemoLoginButton.jsx'

export default function HomePage() {
  usePageTitle(null)
  const { data: categories, error: categoriesError } = useAsync(getCategories, [])
  const { data: featured, error: featuredError } = useAsync(getFeaturedProducts, [])

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero__inner">
          <div className="hero__text">
            <p className="eyebrow">Ferretería y bricolaje</p>
            <h1 id="hero-title">Todo lo que necesitas para tu próximo arreglo en casa</h1>
            <p className="hero__lead">
              Herramientas, tornillería, pintura, fontanería, electricidad y jardín. Precios claros y el stock a la
              vista antes de comprar.
            </p>
            <div className="hero__actions">
              <Link to="/categoria/herramientas-electricas" className="button button--light">
                Ver herramientas eléctricas
              </Link>
              <a href="#categorias" className="button button--ghost-light">
                Todas las categorías
              </a>
            </div>
          </div>
          <div className="hero__art" aria-hidden="true">
            <svg viewBox="0 0 200 200" className="hero__nut">
              <path d="M100 12 176 56v88l-76 44-76-44V56z" />
              <circle cx="100" cy="100" r="34" />
            </svg>
          </div>
        </div>
      </section>

      <section className="section container" id="categorias" aria-labelledby="categorias-title" tabIndex={-1}>
        <h2 id="categorias-title" className="section__title">
          Categorías
        </h2>
        {categoriesError && <ErrorMessage />}
        <ul className="category-grid">
          {categories?.map((c) => (
            <li key={c.slug}>
              <Link to={`/categoria/${c.slug}`} className="category-tile">
                <span className="category-tile__icon">
                  <Icon name={c.icon} size={28} />
                </span>
                <span className="category-tile__name">{c.name}</span>
                <span className="category-tile__count">{c.productCount} productos</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="section container" aria-labelledby="destacados-title">
        <h2 id="destacados-title" className="section__title">
          Destacados
        </h2>
        {featuredError && !categoriesError && <ErrorMessage />}
        {featured && <ProductGrid products={featured} />}
      </section>

      <section className="section demo-guide" id="como-probarla" aria-labelledby="demo-title" tabIndex={-1}>
        <div className="container">
          <p className="eyebrow">Para quien revisa este proyecto</p>
          <h2 id="demo-title" className="section__title">
            Cómo probar la tienda
          </h2>
          <ol className="demo-steps">
            <li>
              <Icon name="cart" />
              <h3>Compra como un cliente</h3>
              <p>Busca, filtra y añade productos al carrito. El carrito se guarda aunque recargues la página.</p>
            </li>
            <li>
              <Icon name="card" />
              <h3>Paga con una tarjeta de prueba</h3>
              <p>
                El pago usa Stripe en modo de prueba: con la tarjeta <code>4242 4242 4242 4242</code>, cualquier fecha
                futura y cualquier CVC, no se cobra nada.
              </p>
            </li>
            <li>
              <Icon name="gauge" />
              <h3>Entra al panel de administración</h3>
              <p>
                Edita productos, cambia el estado de los pedidos y comprueba cómo baja el stock. Todo vuelve a su
                estado original cada noche.
              </p>
              <div className="demo-steps__action">
                <DemoLoginButton />
              </div>
            </li>
          </ol>
          <p className="demo-guide__stack">
            Hecha con React, Supabase (PostgreSQL con seguridad por filas) y Stripe. Publicada en Vercel.
          </p>
        </div>
      </section>
    </>
  )
}
