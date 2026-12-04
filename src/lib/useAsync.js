import { useEffect, useState } from 'react'

/**
 * Ejecuta una función asíncrona y devuelve { data, loading, error }.
 * Vuelve a ejecutarse cuando cambian las dependencias. Si la respuesta llega
 * tarde (el usuario ya cambió de filtro), se descarta.
 */
export function useAsync(fn, deps) {
  const [state, setState] = useState({ data: null, loading: true, error: null })

  useEffect(() => {
    let active = true
    setState((s) => ({ ...s, loading: true, error: null }))
    fn()
      .then((data) => active && setState({ data, loading: false, error: null }))
      .catch((error) => active && setState({ data: null, loading: false, error }))
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return state
}
