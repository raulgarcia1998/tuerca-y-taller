/*
  Lógica de pedidos en el servidor. Aquí se decide el precio de verdad:
  el navegador solo manda qué productos y cuántos; los precios, el stock y
  el envío se leen de la base de datos.
*/
import { getStripe, getSupabaseAdmin } from './clients.js'
import { HttpError } from './http.js'
import { shippingFor } from '../src/lib/pricing.js'

const MAX_LINES = 50
const MAX_QUANTITY = 99
const SLUG = /^[a-z0-9-]{1,80}$/

/** Valida lo que manda el navegador y junta líneas repetidas. */
function parseItems(items) {
  if (!Array.isArray(items) || items.length === 0 || items.length > MAX_LINES) {
    throw new HttpError(400, 'El carrito está vacío o no es válido.')
  }
  const bySlug = new Map()
  for (const item of items) {
    const { slug, quantity } = item ?? {}
    if (typeof slug !== 'string' || !SLUG.test(slug) || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      throw new HttpError(400, 'El carrito no es válido.')
    }
    bySlug.set(slug, Math.min((bySlug.get(slug) ?? 0) + quantity, MAX_QUANTITY))
  }
  return bySlug
}

/** Usuario a partir del token de sesión (si lo hay). Sin token = compra como invitado. */
async function userFromRequest(request) {
  const header = request.headers.get('authorization') ?? ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return null
  const { data, error } = await getSupabaseAdmin().auth.getUser(token)
  if (error || !data.user) throw new HttpError(401, 'Tu sesión ha caducado. Vuelve a iniciar sesión.')
  return data.user
}

export async function createCheckout(request, items) {
  const supabase = getSupabaseAdmin()
  const wanted = parseItems(items)
  const user = await userFromRequest(request)

  const { data: products, error } = await supabase
    .from('products')
    .select('id, slug, name, price_cents, stock, active')
    .in('slug', [...wanted.keys()])
  if (error) throw error

  const problems = []
  const lines = []
  for (const [slug, quantity] of wanted) {
    const product = products.find((p) => p.slug === slug && p.active)
    if (!product) problems.push({ slug, available: 0 })
    else if (product.stock < quantity) problems.push({ slug, name: product.name, available: product.stock })
    else lines.push({ product, quantity })
  }
  if (problems.length) {
    throw new HttpError(409, 'Algunos productos ya no tienen stock suficiente. Revisa el carrito.', problems)
  }

  const subtotal = lines.reduce((sum, l) => sum + l.product.price_cents * l.quantity, 0)
  const shipping = shippingFor(subtotal)

  // 1. Pedido «pendiente» en la base de datos (aún sin pagar).
  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      user_id: user?.id ?? null,
      email: user?.email ?? '', // si es invitado, lo rellenamos con el que escriba en Stripe
      subtotal_cents: subtotal,
      shipping_cents: shipping,
      total_cents: subtotal + shipping,
    })
    .select('id')
    .single()
  if (orderError) throw orderError

  const { error: itemsError } = await supabase.from('order_items').insert(
    lines.map(({ product, quantity }) => ({
      order_id: order.id,
      product_id: product.id,
      product_name: product.name,
      unit_price_cents: product.price_cents,
      quantity,
    })),
  )
  if (itemsError) throw itemsError

  // 2. Sesión de pago en Stripe con esos mismos importes.
  const origin = new URL(request.url).origin
  let session
  try {
    session = await getStripe().checkout.sessions.create(
      {
        mode: 'payment',
        locale: 'es',
        allowed_payment_method_types: ['card'], // en la demo, solo tarjeta: directo a la 4242
        line_items: lines.map(({ product, quantity }) => ({
          quantity,
          price_data: { currency: 'eur', unit_amount: product.price_cents, product_data: { name: product.name } },
        })),
        shipping_options: [
          {
            shipping_rate_data: {
              type: 'fixed_amount',
              display_name: shipping === 0 ? 'Envío gratis' : 'Envío estándar',
              fixed_amount: { amount: shipping, currency: 'eur' },
            },
          },
        ],
        customer_email: user?.email,
        client_reference_id: order.id,
        metadata: { order_id: order.id },
        payment_intent_data: { metadata: { order_id: order.id } },
        expires_at: Math.floor(Date.now() / 1000) + 30 * 60, // 30 minutos para pagar
        custom_text: {
          submit: { message: 'Tienda de demostración: paga con la tarjeta 4242 4242 4242 4242. No se cobra nada.' },
        },
        success_url: `${origin}/pedido/confirmado?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/carrito`,
      },
      { idempotencyKey: `checkout-${order.id}` },
    )
  } catch (stripeError) {
    await supabase.from('orders').update({ status: 'cancelado' }).eq('id', order.id)
    throw stripeError
  }

  await supabase.from('orders').update({ stripe_session_id: session.id }).eq('id', order.id)
  return { url: session.url }
}

async function retrieveSession(id) {
  try {
    return await getStripe().checkout.sessions.retrieve(id)
  } catch (error) {
    if (error.code === 'resource_missing') throw new HttpError(404, 'No encontramos ese pago.')
    throw error
  }
}

/**
 * Comprueba en Stripe si la sesión está pagada y, si lo está, marca el pedido
 * y descuenta el stock. Se puede llamar varias veces (página de confirmación
 * y webhook): mark_order_paid solo actúa la primera vez.
 */
export async function fulfillSession(sessionOrId) {
  const session = typeof sessionOrId === 'string' ? await retrieveSession(sessionOrId) : sessionOrId
  const orderId = session.metadata?.order_id
  if (!orderId) throw new HttpError(404, 'No encontramos ese pedido.')

  const supabase = getSupabaseAdmin()
  const { data: order, error } = await supabase
    .from('orders')
    .select('id, total_cents, stripe_session_id')
    .eq('id', orderId)
    .single()
  if (error || !order) throw new HttpError(404, 'No encontramos ese pedido.')

  // Comprobaciones de seguridad: la sesión es la de este pedido y el importe cuadra.
  if (order.stripe_session_id !== session.id || session.amount_total !== order.total_cents) {
    console.error('La sesión de Stripe no coincide con el pedido', { orderId, sessionId: session.id })
    throw new HttpError(409, 'El pago no coincide con el pedido.')
  }

  if (session.payment_status === 'paid') {
    const { error: rpcError } = await supabase.rpc('mark_order_paid', {
      p_order_id: order.id,
      p_stripe_session_id: session.id,
    })
    if (rpcError) throw rpcError
    const email = session.customer_details?.email
    if (email) await supabase.from('orders').update({ email }).eq('id', order.id).eq('email', '')
  }
  return order.id
}

/** El cliente no pagó a tiempo: el pedido pendiente pasa a cancelado. */
export async function cancelExpiredSession(session) {
  const orderId = session.metadata?.order_id
  if (!orderId) return
  await getSupabaseAdmin().from('orders').update({ status: 'cancelado' }).eq('id', orderId).eq('status', 'pendiente')
}

/** Resumen del pedido para la página de confirmación. */
export async function getOrderSummary(orderId) {
  const { data, error } = await getSupabaseAdmin()
    .from('orders')
    .select('id, status, email, subtotal_cents, shipping_cents, total_cents, created_at, items:order_items(product_name, quantity, unit_price_cents)')
    .eq('id', orderId)
    .single()
  if (error) throw error
  return data
}
