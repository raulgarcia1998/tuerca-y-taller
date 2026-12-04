import { useId } from 'react'
import Icon from './Icon.jsx'

/* Selector de cantidad: botones − / + y un campo numérico editable. */
export default function QuantityInput({ value, onChange, max, label = 'Cantidad', productName }) {
  const id = useId()
  const set = (n) => onChange(Math.max(1, Math.min(Number.isFinite(n) ? n : 1, max)))
  const name = productName ? ` de ${productName}` : ''

  return (
    <div className="quantity">
      <label htmlFor={id} className="visually-hidden">
        {label}
        {name}
      </label>
      <button type="button" onClick={() => set(value - 1)} disabled={value <= 1} aria-label={`Quitar una unidad${name}`}>
        <Icon name="minus" size={18} />
      </button>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min="1"
        max={max}
        value={value}
        onChange={(e) => set(parseInt(e.target.value, 10))}
      />
      <button type="button" onClick={() => set(value + 1)} disabled={value >= max} aria-label={`Añadir una unidad${name}`}>
        <Icon name="plus" size={18} />
      </button>
    </div>
  )
}
