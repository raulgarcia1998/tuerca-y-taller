import { useEffect, useId, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from './Icon.jsx'

export default function SearchForm() {
  const id = useId()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [value, setValue] = useState(params.get('q') ?? '')

  // Si la búsqueda cambia desde fuera (atrás/adelante), actualizamos el campo.
  useEffect(() => setValue(params.get('q') ?? ''), [params])

  function onSubmit(e) {
    e.preventDefault()
    const q = value.trim()
    navigate(q ? `/buscar?q=${encodeURIComponent(q)}` : '/buscar')
  }

  return (
    <form className="search" role="search" onSubmit={onSubmit}>
      <label htmlFor={id} className="visually-hidden">
        Buscar productos
      </label>
      <input
        id={id}
        type="search"
        name="q"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Buscar taladros, tornillos, pintura…"
        autoComplete="off"
        enterKeyHint="search"
      />
      <button type="submit" className="search__button">
        <Icon name="search" size={20} />
        <span className="visually-hidden">Buscar</span>
      </button>
    </form>
  )
}
