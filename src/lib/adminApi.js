/*
  Operaciones del panel de administración. Se hacen desde el navegador con la
  sesión del administrador: es la base de datos (RLS + permisos) la que
  comprueba que de verdad es admin. Si un cliente llamara a estas funciones,
  Supabase le denegaría todo.
*/
import { supabase } from './supabase.js'
import { normalize } from './catalogApi.js'
import { prepareImage, smallPath } from './images.js'

const BUCKET = 'productos'

function unwrap({ data, error }) {
  if (error) {
    if (error.code === '23505') throw new Error('Ya existe un producto con esa dirección (slug). Cambia el nombre o el slug.')
    throw new Error(error.message)
  }
  return data
}

/** «Taladro percutor 750 W» → «taladro-percutor-750-w» */
export const slugify = (text) =>
  normalize(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)

/** «12,50» o «12.5» → 1250. Devuelve null si no es un precio válido. */
export function parseEuros(text) {
  const value = Number(String(text).trim().replace(',', '.'))
  if (!Number.isFinite(value) || value <= 0 || value > 100000) return null
  return Math.round(value * 100)
}

export const centsToInput = (cents) => (cents / 100).toFixed(2).replace('.', ',')

// ---------- Resumen ----------

export async function getDashboard() {
  const [allOrders, products] = await Promise.all([
    supabase.rpc('admin_orders').then(unwrap),
    supabase.from('products').select('id, slug, name, stock, active').order('stock').then(unwrap),
  ])
  const orders = allOrders.filter((o) => o.paid_at)
  const valid = orders.filter((o) => o.status !== 'cancelado')
  return {
    salesCents: valid.reduce((sum, o) => sum + o.total_cents, 0),
    paidOrders: valid.length,
    toShip: orders.filter((o) => o.status === 'pagado').length,
    lowStock: products.filter((p) => p.active && p.stock <= 5),
  }
}

// ---------- Pedidos ----------

// Los pedidos se leen con una función de la base de datos (admin_orders) y no
// con la tabla: así la cuenta demo recibe los correos de clientes ocultos.
export async function listOrders(status) {
  return unwrap(await supabase.rpc('admin_orders', status ? { p_status: status } : {}))
}

export async function updateOrderStatus(id, status) {
  unwrap(await supabase.rpc('admin_set_order_status', { p_order_id: id, p_status: status }))
}

// ---------- Demo ----------

/** Guarda el catálogo actual como el estado al que vuelve la demo cada noche. Devuelve cuántos productos. */
export async function saveDemoBaseline() {
  return unwrap(await supabase.rpc('save_demo_baseline'))
}

export async function resetDemo() {
  unwrap(await supabase.rpc('reset_demo'))
}

// ---------- Productos ----------

export async function listAllProducts() {
  return unwrap(
    await supabase
      .from('products')
      .select('id, slug, name, brand, price_cents, stock, active, featured, category:categories(name)')
      .order('name'),
  )
}

export async function getProductForEdit(id) {
  const row = unwrap(
    await supabase
      .from('products')
      .select('*, images:product_images(id, path, alt, width, height, position)')
      .eq('id', id)
      .maybeSingle(),
  )
  if (row) row.images.sort((a, b) => a.position - b.position)
  return row
}

export async function listCategories() {
  return unwrap(await supabase.from('categories').select('id, name').order('position'))
}

/** Crea (sin id) o actualiza (con id). Devuelve el producto guardado. */
export async function saveProduct(id, fields) {
  const query = id
    ? supabase.from('products').update(fields).eq('id', id)
    : supabase.from('products').insert(fields)
  return unwrap(await query.select('id, slug').single())
}

/**
 * keepFiles: la cuenta demo no borra archivos de Storage (la restauración
 * nocturna vuelve a enlazar las fotos), solo las filas de la base de datos.
 */
export async function deleteProduct(product, { keepFiles = false } = {}) {
  // Primero las fotos de Storage (las filas de product_images se borran solas en cascada).
  const paths = product.images.flatMap((img) => [img.path, smallPath(img.path)])
  if (paths.length && !keepFiles) await removeFiles(paths)
  unwrap(await supabase.from('products').delete().eq('id', product.id))
}

// ---------- Fotos ----------

export async function uploadImage(productId, file, alt, position) {
  const { large, small } = await prepareImage(file)
  const path = `${productId}/${crypto.randomUUID()}.webp`
  const upload = (p, blob) =>
    supabase.storage.from(BUCKET).upload(p, blob, { contentType: 'image/webp', cacheControl: '31536000' })
  for (const [p, img] of [[path, large], [smallPath(path), small]]) {
    const { error } = await upload(p, img.blob)
    if (error) throw new Error(`No se ha podido subir la foto: ${error.message}`)
  }
  return unwrap(
    await supabase
      .from('product_images')
      .insert({ product_id: productId, path, alt, width: large.width, height: large.height, position })
      .select('id, path, alt, width, height, position')
      .single(),
  )
}

export async function updateImageAlt(id, alt) {
  unwrap(await supabase.from('product_images').update({ alt }).eq('id', id))
}

/** Borra archivos de Storage y comprueba que de verdad se han borrado. */
async function removeFiles(paths) {
  const { data, error } = await supabase.storage.from(BUCKET).remove(paths)
  // Ojo: si faltan permisos, Storage no da error, simplemente no borra nada.
  if (error || data.length === 0) {
    throw new Error(`No se han podido borrar las fotos${error ? `: ${error.message}` : ' (revisa los permisos de Storage)'}.`)
  }
}

export async function deleteImage(image, { keepFiles = false } = {}) {
  if (!keepFiles) await removeFiles([image.path, smallPath(image.path)])
  unwrap(await supabase.from('product_images').delete().eq('id', image.id))
}
