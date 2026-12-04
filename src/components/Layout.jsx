import { useEffect, useRef } from 'react'
import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import DemoBanner from './DemoBanner.jsx'
import Footer from './Footer.jsx'
import Header from './Header.jsx'

export default function Layout() {
  const { pathname, hash } = useLocation()
  const main = useRef(null)
  const firstRender = useRef(true)

  // Al cambiar de página, el foco va al contenido nuevo (como haría una web de páginas
  // normales). Así quien navega con teclado o lector de pantalla no se queda en el menú.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    if (!hash) main.current?.focus({ preventScroll: true })
  }, [pathname, hash])

  // Enlaces a una sección (/#como-probarla).
  useEffect(() => {
    if (!hash) return
    const target = document.getElementById(decodeURIComponent(hash.slice(1)))
    if (target) {
      target.scrollIntoView()
      target.focus({ preventScroll: true })
    }
  }, [pathname, hash])

  return (
    <>
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>
      <DemoBanner />
      <Header />
      <main id="contenido" ref={main} tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
      <ScrollRestoration />
    </>
  )
}
