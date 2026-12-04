const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })

/** 5995 → «59,95 €» */
export const formatPrice = (cents) => euros.format(cents / 100)
