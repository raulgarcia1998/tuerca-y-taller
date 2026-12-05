/* Llamadas del navegador a nuestras funciones de servidor (carpeta api/). */
import { supabase } from './supabase.js'

export class CheckoutError extends Error {
  constructor(message, details) {
    super(message)
    this.details = details
  }
}

async function post(path, body) {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  let response
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: JSON.stringify(body),
    })
  } catch {
    throw new CheckoutError('No hay conexión. Comprueba tu red e inténtalo de nuevo.')
  }
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new CheckoutError(payload.error ?? 'No se ha podido completar.', payload.details)
  return payload
}

/** Crea el pedido y devuelve la URL de pago de Stripe. Si hay sesión, el pedido queda en «Mis pedidos». */
export const startCheckout = (lines) =>
  post('/api/checkout', { items: lines.map(({ slug, quantity }) => ({ slug, quantity })) })

/** Al volver de Stripe: confirma el pago y devuelve el resumen del pedido. */
export const confirmOrder = (sessionId) => post('/api/confirm-order', { sessionId })
