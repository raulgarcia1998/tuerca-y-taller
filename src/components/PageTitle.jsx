import { useEffect } from 'react'

/** Cambia el título de la pestaña: importante para lectores de pantalla y para el historial. */
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Tuerca & Taller` : 'Tuerca & Taller · Tienda de demostración'
  }, [title])
}
