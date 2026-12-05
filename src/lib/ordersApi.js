/*
  Pedidos del usuario con sesión. No hace falta filtrar por usuario aquí:
  la regla RLS «Ver mis pedidos» ya solo devuelve los suyos.
*/
import { supabase } from './supabase.js'

export const STATUS_LABELS = {
  pendiente: 'Pendiente de pago',
  pagado: 'Pagado',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
}

/** Número de pedido corto y legible a partir del id (uuid). */
export const orderNumber = (id) => id.slice(0, 8).toUpperCase()

const dateFormat = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
export const formatDate = (iso) => dateFormat.format(new Date(iso))

/** Solo los pedidos pagados: un pago abandonado a medias no es un pedido para el cliente. */
export async function getMyOrders() {
  const { data, error } = await supabase
    .from('orders')
    .select('id, status, total_cents, shipping_cents, paid_at, items:order_items(id, product_name, quantity, unit_price_cents)')
    .not('paid_at', 'is', null)
    .order('paid_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data
}
