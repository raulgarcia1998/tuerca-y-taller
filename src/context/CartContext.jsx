/*
  Carrito: guarda solo { slug, quantity } en localStorage.
  Los precios NO se guardan aquí: se leen siempre del catálogo, para que nadie
  pueda cambiar un precio editando el localStorage. Al pagar, el servidor
  volverá a calcular el total (paso 7).
*/
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react'

const STORAGE_KEY = 'tuerca-taller:carrito'
const MAX_PER_LINE = 99

const CartContext = createContext(null)

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (!Array.isArray(saved)) return []
    return saved.filter(
      (line) => typeof line?.slug === 'string' && Number.isInteger(line.quantity) && line.quantity > 0,
    )
  } catch {
    return []
  }
}

const clamp = (n, max) => Math.max(1, Math.min(n, max ?? MAX_PER_LINE, MAX_PER_LINE))

function reducer(lines, action) {
  switch (action.type) {
    case 'add': {
      const current = lines.find((l) => l.slug === action.slug)
      if (current) {
        return lines.map((l) =>
          l.slug === action.slug ? { ...l, quantity: clamp(l.quantity + action.quantity, action.max) } : l,
        )
      }
      return [...lines, { slug: action.slug, quantity: clamp(action.quantity, action.max) }]
    }
    case 'set':
      return lines.map((l) => (l.slug === action.slug ? { ...l, quantity: clamp(action.quantity, action.max) } : l))
    case 'remove':
      return lines.filter((l) => l.slug !== action.slug)
    case 'clear':
      return []
    case 'replace':
      return action.lines
    default:
      return lines
  }
}

export function CartProvider({ children }) {
  const [lines, dispatch] = useReducer(reducer, undefined, load)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines))
  }, [lines])

  // Si el carrito cambia en otra pestaña, lo sincronizamos aquí.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) dispatch({ type: 'replace', lines: load() })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const add = useCallback((slug, quantity = 1, max) => dispatch({ type: 'add', slug, quantity, max }), [])
  const setQuantity = useCallback((slug, quantity, max) => dispatch({ type: 'set', slug, quantity, max }), [])
  const remove = useCallback((slug) => dispatch({ type: 'remove', slug }), [])
  const clear = useCallback(() => dispatch({ type: 'clear' }), [])

  const value = useMemo(
    () => ({
      lines,
      count: lines.reduce((sum, l) => sum + l.quantity, 0),
      quantityOf: (slug) => lines.find((l) => l.slug === slug)?.quantity ?? 0,
      add,
      setQuantity,
      remove,
      clear,
    }),
    [lines, add, setQuantity, remove, clear],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart debe usarse dentro de <CartProvider>')
  return ctx
}
