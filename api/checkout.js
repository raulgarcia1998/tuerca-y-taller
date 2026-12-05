// POST /api/checkout  { items: [{ slug, quantity }] }  →  { url } de Stripe Checkout
import { handle, json, readJson } from '../server/http.js'
import { createCheckout } from '../server/orders.js'

export const POST = handle(async (request) => {
  const { items } = await readJson(request)
  return json(await createCheckout(request, items))
})
