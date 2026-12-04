/*
  Capa de acceso al catálogo.

  Las pantallas solo hablan con estas funciones, nunca con los datos directamente.
  Hoy leen de src/data/catalog.js; cuando conectemos Supabase, solo cambia este
  archivo (mismas funciones, mismas respuestas) y las pantallas no se tocan.
  Por eso ya son asíncronas aunque ahora no haga falta.
*/
import { categories, products } from '../data/catalog.js'

/** Quita tildes y pasa a minúsculas, para que «tornillos» encuentre «Tornillería». */
export function normalize(text) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

const SORTS = {
  relevancia: () => 0,
  'precio-asc': (a, b) => a.priceCents - b.priceCents,
  'precio-desc': (a, b) => b.priceCents - a.priceCents,
  nombre: (a, b) => a.name.localeCompare(b.name, 'es'),
}

export const SORT_OPTIONS = [
  { value: 'relevancia', label: 'Relevancia' },
  { value: 'precio-asc', label: 'Precio: de menor a mayor' },
  { value: 'precio-desc', label: 'Precio: de mayor a menor' },
  { value: 'nombre', label: 'Nombre (A–Z)' },
]

export async function getCategories() {
  return categories
}

export async function getCategory(slug) {
  return categories.find((c) => c.slug === slug) ?? null
}

/**
 * Busca productos. Todos los filtros son opcionales.
 * @param {{ category?: string, q?: string, brands?: string[], minPrice?: number,
 *           maxPrice?: number, sort?: string, inStock?: boolean }} filters
 *        minPrice y maxPrice en euros.
 */
export async function getProducts(filters = {}) {
  const { category, q, brands = [], minPrice, maxPrice, sort = 'relevancia', inStock } = filters
  const words = q ? normalize(q).split(/\s+/).filter(Boolean) : []

  const result = products.filter((p) => {
    if (category && p.category !== category) return false
    if (brands.length && !brands.includes(p.brand)) return false
    if (minPrice != null && p.priceCents < minPrice * 100) return false
    if (maxPrice != null && p.priceCents > maxPrice * 100) return false
    if (inStock && p.stock <= 0) return false
    if (words.length) {
      const categoryName = categories.find((c) => c.slug === p.category)?.name ?? ''
      const haystack = normalize(`${p.name} ${p.brand} ${categoryName} ${p.description}`)
      if (!words.every((w) => haystack.includes(w))) return false
    }
    return true
  })

  return [...result].sort(SORTS[sort] ?? SORTS.relevancia)
}

/** Marcas disponibles dentro de una categoría o búsqueda, para el filtro. */
export async function getBrands(filters = {}) {
  const list = await getProducts({ category: filters.category, q: filters.q })
  return [...new Set(list.map((p) => p.brand))].sort((a, b) => a.localeCompare(b, 'es'))
}

export async function getFeaturedProducts() {
  return products.filter((p) => p.featured)
}

export async function getProduct(slug) {
  return products.find((p) => p.slug === slug) ?? null
}

/** Varios productos a la vez (para el carrito). Devuelve solo los que existen. */
export async function getProductsBySlugs(slugs) {
  return products.filter((p) => slugs.includes(p.slug))
}

export async function getRelatedProducts(product, limit = 4) {
  return products
    .filter((p) => p.category === product.category && p.slug !== product.slug)
    .slice(0, limit)
}
