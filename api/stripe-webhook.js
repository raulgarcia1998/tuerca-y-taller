// POST /api/stripe-webhook  ←  avisos automáticos de Stripe
// Es la vía fiable: aunque el cliente cierre la pestaña antes de volver a la
// tienda, Stripe nos avisa del pago. La firma garantiza que el aviso es de Stripe.
import { getStripe, webhookSecret } from '../server/clients.js'
import { handle, json } from '../server/http.js'
import { cancelExpiredSession, fulfillSession } from '../server/orders.js'

export const POST = handle(async (request) => {
  const signature = request.headers.get('stripe-signature')
  const body = await request.text() // el cuerpo sin tocar: la firma se calcula sobre él

  let event
  try {
    event = await getStripe().webhooks.constructEventAsync(body, signature, webhookSecret())
  } catch {
    return json({ error: 'Firma no válida' }, 400)
  }

  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
      await fulfillSession(event.data.object)
      break
    case 'checkout.session.expired':
      await cancelExpiredSession(event.data.object)
      break
  }
  return json({ received: true })
})
