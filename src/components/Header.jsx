import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { getCategories } from '../lib/catalogApi.js'
import { useAsync } from '../lib/useAsync.js'
import Icon from './Icon.jsx'
import Logo from './Logo.jsx'
import SearchForm from './SearchForm.jsx'

export default function Header() {
  const { count } = useCart()
  const { user, isAdmin } = useAuth()
  const { data: categories } = useAsync(getCategories, [])
  const cartLabel = count === 0 ? 'Carrito, vacío' : `Carrito, ${count} ${count === 1 ? 'producto' : 'productos'}`

  return (
    <header className="site-header">
      <div className="container site-header__top">
        <Link to="/" className="site-header__logo" aria-label="Tuerca & Taller, inicio">
          <Logo />
        </Link>
        <SearchForm />
        {isAdmin && (
          <Link to="/admin" className="header-link header-link--admin">
            <Icon name="gauge" />
            <span className="header-link__text">Panel</span>
          </Link>
        )}
        <Link to={user ? '/cuenta' : '/entrar'} className="header-link header-link--account">
          <Icon name="user" />
          <span className="header-link__text">{user ? 'Mi cuenta' : 'Entrar'}</span>
        </Link>
        <Link to="/carrito" className="cart-link" aria-label={cartLabel}>
          <span className="cart-link__icon">
            <Icon name="cart" />
            {count > 0 && (
              <span className="cart-link__count" aria-hidden="true">
                {count > 99 ? '99+' : count}
              </span>
            )}
          </span>
          <span className="cart-link__text" aria-hidden="true">
            Carrito
          </span>
        </Link>
      </div>
      <nav className="category-nav" aria-label="Categorías">
        <ul className="container category-nav__list">
          {categories?.map((c) => (
            <li key={c.slug}>
              <NavLink to={`/categoria/${c.slug}`}>{c.name}</NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
