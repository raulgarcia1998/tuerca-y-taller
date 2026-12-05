import { Link } from 'react-router-dom'
import { getCategories } from '../lib/catalogApi.js'
import { useAsync } from '../lib/useAsync.js'
import Logo from './Logo.jsx'

export default function Footer() {
  const { data: categories } = useAsync(getCategories, [])
  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div>
          <Logo />
          <p className="site-footer__note">
            Tienda de demostración creada como proyecto de portfolio. Los productos, las marcas y los precios
            son inventados: no se vende nada ni se cobra dinero real.
          </p>
        </div>
        <nav aria-label="Categorías (pie de página)">
          <h2 className="site-footer__title">Categorías</h2>
          <ul>
            {categories?.map((c) => (
              <li key={c.slug}>
                <Link to={`/categoria/${c.slug}`}>{c.name}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className="site-footer__title">Sobre el proyecto</h2>
          <ul>
            <li>
              <Link to="/#como-probarla">Cómo probar la tienda</Link>
            </li>
            <li>
              <a href="https://raulgarciasegura.vercel.app">Portfolio de Raúl García</a>
            </li>
            <li>
              <a href="https://github.com/raulgarcia1998/tuerca-y-taller">Código en GitHub</a>
            </li>
          </ul>
        </div>
      </div>
      <p className="container site-footer__bottom">Diseño y desarrollo: Raúl García Segura · {new Date().getFullYear()}</p>
    </footer>
  )
}
