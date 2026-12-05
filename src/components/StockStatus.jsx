import { LOW_STOCK } from '../lib/catalogApi.js'

export default function StockStatus({ stock }) {
  if (stock <= 0) return <p className="stock stock--out">Agotado</p>
  if (stock <= LOW_STOCK)
    return <p className="stock stock--low">Quedan {stock === 1 ? '1 unidad' : `${stock} unidades`}</p>
  return <p className="stock stock--in">En stock</p>
}
