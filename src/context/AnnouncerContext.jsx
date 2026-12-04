/*
  Avisos breves («Añadido al carrito»): se ven en pantalla unos segundos y,
  además, los lectores de pantalla los leen gracias a role="status".
*/
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

const AnnouncerContext = createContext(() => {})

export function AnnouncerProvider({ children }) {
  const [message, setMessage] = useState('')
  const timer = useRef()

  const announce = useCallback((text) => {
    clearTimeout(timer.current)
    setMessage('')
    // Pequeña pausa para que el lector de pantalla lea el mismo texto dos veces seguidas.
    requestAnimationFrame(() => setMessage(text))
    timer.current = setTimeout(() => setMessage(''), 4000)
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <AnnouncerContext.Provider value={announce}>
      {children}
      <div className="toast" role="status" aria-live="polite" data-visible={message ? 'true' : 'false'}>
        {message}
      </div>
    </AnnouncerContext.Provider>
  )
}

export const useAnnounce = () => useContext(AnnouncerContext)
