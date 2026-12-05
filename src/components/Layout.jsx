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

  // Enlaces a una sección (/#como-probarla, /cuenta#pedidos). Si la sección aún no
  // existe (la página está cargando datos), se reintenta durante unos 2 segundos.
  useEffect(() => {
    if (!hash) return
    const id = decodeURIComponent(hash.slice(1))
    let tries = 0
    let frame
    const go = () => {
      const target = document.getElementById(id)
      if (target) {
        target.scrollIntoView()
        target.focus({ preventScroll: true })
      } else if (tries++ < 120) {
        frame = requestAnimationFrame(go)
      }
    }
    go()
    return () => cancelAnimationFrame(frame)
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
