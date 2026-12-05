/*
  Capa de acceso al catálogo: las pantallas solo hablan con estas funciones.
  Los datos vienen de Supabase y aquí se traducen al formato que usan las
  pantallas (camelCase, precio en céntimos, galería de imágenes…).
*/
import { supabase } from './supabase.js'

/** Por debajo de esta cantidad se muestra «Quedan pocas unidades». */
export const LOW_STOCK = 5

export const SORT_OPTIONS = [
  { value: 'relevancia', label: 'Relevancia' },
  { value: 'precio-asc', label: 'Precio: de menor a mayor' },
  { value: 'precio-desc', label: 'Precio: de mayor a menor' },
  { value: 'nombre', label: 'Nombre (A–Z)' },
]

/** Quita tildes y pasa a minúsculas, para que «tornilleria» encuentre «Tornillería». */
export function normalize(text) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

// Columnas que pedimos de cada producto. «categories!inner» trae su categoría
// y permite filtrar por ella (inner = solo productos que tengan categoría).
const PRODUCT_FIELDS = `
  id, slug, name, brand, description, specs, price_cents, stock, featured,
  category:categories!inner ( slug, name, icon ),
  images:product_images ( path, alt, width, height, position )
`

const VIEWS = ['vista general', 'detalle', 'en uso']

function toProduct(row) {
  const images = [...(row.images ?? [])].sort((a, b) => a.position - b.position)
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    description: row.description,
    specs: row.specs,
    priceCents: row.price_cents,
    stock: row.stock,
    featured: row.featured,
    category: row.category.slug,
    categoryName: row.category.name,
    categoryIcon: row.category.icon,
    // Sin fotos todavía: tres imágenes provisionales con su texto alternativo.
    images: images.length ? images : VIEWS.map((view) => ({ alt: `${row.name}, ${view}` })),
  }
}

/** Lanza el error de Supabase si lo hay; si no, devuelve los datos. */
function unwrap({ data, error }) {
  if (error) throw new Error(error.message)
  return data
}

// Las categorías casi nunca cambian y las usan cabecera, pie y portada:
// se piden una vez y se reutilizan.
let categoriesPromise = null

export function getCategories() {
  categoriesPromise ??= supabase
    .from('categories')
    .select('slug, name, description, icon, products(count)')
    .order('position')
    .then(unwrap)
    .then((rows) => rows.map(({ products, ...c }) => ({ ...c, productCount: products[0]?.count ?? 0 })))
    .catch((error) => {
      categoriesPromise = null // si falla, que el siguiente intento vuelva a pedirlas
      throw error
    })
  return categoriesPromise
}

export async function getCategory(slug) {
  const categories = await getCategories()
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

  let query = supabase.from('products').select(PRODUCT_FIELDS)
  if (category) query = query.eq('category.slug', category)
  if (brands.length) query = query.in('brand', brands)
  if (minPrice != null) query = query.gte('price_cents', Math.round(minPrice * 100))
  if (maxPrice != null) query = query.lte('price_cents', Math.round(maxPrice * 100))
  if (inStock) query = query.gt('stock', 0)

  if (sort === 'precio-asc') query = query.order('price_cents')
  else if (sort === 'precio-desc') query = query.order('price_cents', { ascending: false })
  else if (sort === 'nombre') query = query.order('name')
  else query = query.order('category_id').order('name')

  let products = unwrap(await query).map(toProduct)

  // La búsqueda por texto se hace aquí para ignorar tildes («tornilleria»).
  // Con 30 productos es instantáneo. TODO: si el catálogo crece mucho, pasarla
  // a la base de datos con búsqueda de texto completo (full-text search) de PostgreSQL.
  const words = q ? normalize(q).split(/\s+/).filter(Boolean) : []
  if (words.length) {
    products = products.filter((p) => {
      const haystack = normalize(`${p.name} ${p.brand} ${p.categoryName} ${p.description}`)
      return words.every((w) => haystack.includes(w))
    })
  }
  return products
}

/** Marcas disponibles dentro de una categoría o búsqueda, para el filtro. */
export async function getBrands(filters = {}) {
  const list = await getProducts({ category: filters.category, q: filters.q })
  return [...new Set(list.map((p) => p.brand))].sort((a, b) => a.localeCompare(b, 'es'))
}

export async function getFeaturedProducts() {
  const rows = unwrap(await supabase.from('products').select(PRODUCT_FIELDS).eq('featured', true).order('category_id'))
  return rows.map(toProduct)
}

export async function getProduct(slug) {
  const row = unwrap(await supabase.from('products').select(PRODUCT_FIELDS).eq('slug', slug).maybeSingle())
  return row ? toProduct(row) : null
}

/** Varios productos a la vez (para el carrito). Devuelve solo los que existen. */
export async function getProductsBySlugs(slugs) {
  if (!slugs.length) return []
  const rows = unwrap(await supabase.from('products').select(PRODUCT_FIELDS).in('slug', slugs))
  return rows.map(toProduct)
}

export async function getRelatedProducts(product, limit = 4) {
  const rows = unwrap(
    await supabase
      .from('products')
      .select(PRODUCT_FIELDS)
      .eq('category.slug', product.category)
      .neq('slug', product.slug)
      .order('name')
      .limit(limit),
  )
  return rows.map(toProduct)
}
