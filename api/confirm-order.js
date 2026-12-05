// POST /api/confirm-order  { sessionId }  →  resumen del pedido
// La llama la página /pedido/confirmado al volver de Stripe. El session_id es
// largo y aleatorio: solo lo conoce quien acaba de pagar.
import { HttpError, handle, json, readJson } from '../server/http.js'
import { fulfillSession, getOrderSummary } from '../server/orders.js'

export const POST = handle(async (request) => {
  const { sessionId } = await readJson(request)
  if (typeof sessionId !== 'string' || !/^cs_[A-Za-z0-9_]{10,200}$/.test(sessionId)) {
    throw new HttpError(400, 'Falta el identificador del pago.')
  }
  const orderId = await fulfillSession(sessionId)
  return json(await getOrderSummary(orderId))
})
