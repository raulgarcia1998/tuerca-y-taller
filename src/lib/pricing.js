/*
  Reglas de precio del pedido. El servidor (paso 7, pago con Stripe) aplicará
  estas mismas reglas: el navegador solo las usa para mostrar el resumen.
*/
export const FREE_SHIPPING_FROM_CENTS = 4900
export const SHIPPING_CENTS = 495

export function shippingFor(subtotalCents) {
  if (subtotalCents === 0) return 0
  return subtotalCents >= FREE_SHIPPING_FROM_CENTS ? 0 : SHIPPING_CENTS
}
