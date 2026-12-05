/*
  Listado de productos: sirve para una categoría (/categoria/:slug) y para el
  buscador (/buscar?q=...). Los filtros viven en la URL (?marca=...&orden=...),
  así se pueden compartir, recargar y usar los botones atrás/adelante.
*/
import { useId, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import Breadcrumbs from '../components/Breadcrumbs.jsx'
import ErrorMessage from '../components/ErrorMessage.jsx'
import Icon from '../components/Icon.jsx'
import ProductGrid from '../components/ProductGrid.jsx'
import { usePageTitle } from '../components/PageTitle.jsx'
import { getBrands, getCategories, getCategory, getProducts, SORT_OPTIONS } from '../lib/catalogApi.js'
import { useAsync } from '../lib/useAsync.js'
import NotFoundPage from './NotFoundPage.jsx'

const toNumber = (value) => {
  if (value == null || value === '') return undefined
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

export default function ProductListPage() {
  const { slug } = useParams()
  const [params, setParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const panelId = useId()

  const isSearch = !slug
  const q = params.get('q')?.trim() ?? ''
  const filters = {
    category: slug ?? params.get('categoria') ?? undefined,
    q: q || undefined,
    brands: params.getAll('marca'),
    minPrice: toNumber(params.get('min')),
    maxPrice: toNumber(params.get('max')),
    sort: params.get('orden') ?? 'relevancia',
    inStock: params.get('stock') === '1',
  }
  const key = params.toString()

  const { data: category, loading: categoryLoading, error: categoryError } = useAsync(
    () => (slug ? getCategory(slug) : Promise.resolve(null)),
    [slug],
  )
  const { data: categories } = useAsync(getCategories, [])
  const { data: brands } = useAsync(() => getBrands(filters), [slug, q, filters.category])
  const { data: results, loading, error } = useAsync(() => getProducts(filters), [slug, key])

  const title = isSearch ? (q ? `Resultados para «${q}»` : 'Todos los productos') : category?.name
  usePageTitle(title)

  if (slug && !categoryLoading && !categoryError && !category) {
    return <NotFoundPage title="Categoría no encontrada" text="Esa categoría no existe. Prueba con el menú o el buscador." />
  }

  /** Cambia un parámetro de la URL; null lo borra. */
  function update(changes) {
    const next = new URLSearchParams(params)
    for (const [name, value] of Object.entries(changes)) {
      next.delete(name)
      if (Array.isArray(value)) value.forEach((v) => next.append(name, v))
      else if (value != null && value !== '') next.set(name, value)
    }
    setParams(next, { replace: true, preventScrollReset: true })
  }

  function toggleBrand(brand) {
    const list = filters.brands.includes(brand)
      ? filters.brands.filter((b) => b !== brand)
      : [...filters.brands, brand]
    update({ marca: list })
  }

  function onPriceSubmit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    update({ min: form.get('min'), max: form.get('max') })
  }

  const activeCount =
    filters.brands.length +
    (filters.minPrice != null || filters.maxPrice != null ? 1 : 0) +
    (filters.inStock ? 1 : 0) +
    (isSearch && filters.category ? 1 : 0)

  const clearFilters = () => update({ marca: null, min: null, max: null, stock: null, categoria: null })

  return (
    <div className="container listing">
      <Breadcrumbs items={[{ label: isSearch ? 'Buscar' : (category?.name ?? '…') }]} />

      <header className="listing__header">
        <h1>{title}</h1>
        {category && <p className="listing__intro">{category.description}</p>}
      </header>

      <div className="listing__toolbar">
        <button
          type="button"
          className="button button--secondary listing__filters-toggle"
          aria-expanded={filtersOpen}
          aria-controls={panelId}
          onClick={() => setFiltersOpen((open) => !open)}
        >
          <Icon name="filter" size={20} />
          Filtros{activeCount > 0 && ` (${activeCount})`}
        </button>

        <p className="listing__count" role="status">
          {loading ? 'Buscando…' : error ? '' : `${results.length} ${results.length === 1 ? 'producto' : 'productos'}`}
        </p>

        <label className="listing__sort">
          <span className="listing__sort-label">Ordenar por</span>
          <select value={filters.sort} onChange={(e) => update({ orden: e.target.value === 'relevancia' ? null : e.target.value })}>
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="listing__body">
        <aside id={panelId} className="filters" data-open={filtersOpen} aria-label="Filtros">
          {isSearch && categories && (
            <fieldset className="filters__group">
              <legend>Categoría</legend>
              <label className="check">
                <input
                  type="radio"
                  name="categoria"
                  checked={!filters.category}
                  onChange={() => update({ categoria: null, marca: null })}
                />
                Todas
              </label>
              {categories.map((c) => (
                <label className="check" key={c.slug}>
                  <input
                    type="radio"
                    name="categoria"
                    checked={filters.category === c.slug}
                    onChange={() => update({ categoria: c.slug, marca: null })}
                  />
                  {c.name}
                </label>
              ))}
            </fieldset>
          )}

          {brands && brands.length > 0 && (
            <fieldset className="filters__group">
              <legend>Marca</legend>
              {brands.map((brand) => (
                <label className="check" key={brand}>
                  <input type="checkbox" checked={filters.brands.includes(brand)} onChange={() => toggleBrand(brand)} />
                  {brand}
                </label>
              ))}
            </fieldset>
          )}

          <form className="filters__group" onSubmit={onPriceSubmit} key={`${params.get('min')}-${params.get('max')}`}>
            <fieldset>
              <legend>Precio (€)</legend>
              <div className="price-range">
                <label>
                  <span>Desde</span>
                  <input type="number" name="min" min="0" step="1" inputMode="numeric" defaultValue={params.get('min') ?? ''} />
                </label>
                <label>
                  <span>Hasta</span>
                  <input type="number" name="max" min="0" step="1" inputMode="numeric" defaultValue={params.get('max') ?? ''} />
                </label>
              </div>
              <button type="submit" className="button button--secondary button--small">
                Aplicar precio
              </button>
            </fieldset>
          </form>

          <fieldset className="filters__group">
            <legend>Disponibilidad</legend>
            <label className="check">
              <input type="checkbox" checked={filters.inStock} onChange={(e) => update({ stock: e.target.checked ? '1' : null })} />
              Solo con stock
            </label>
          </fieldset>

          {activeCount > 0 && (
            <button type="button" className="button button--link" onClick={clearFilters}>
              Quitar filtros
            </button>
          )}
        </aside>

        <section className="listing__results" aria-label="Resultados">
          {error ? (
            <ErrorMessage />
          ) : !loading && results.length === 0 ? (
            <div className="empty-state">
              <h2>No hay productos que coincidan</h2>
              <p>Prueba con otras palabras o quita algún filtro.</p>
              {activeCount > 0 && (
                <button type="button" className="button button--secondary" onClick={clearFilters}>
                  Quitar filtros
                </button>
              )}
            </div>
          ) : (
            results && <ProductGrid products={results} headingLevel={2} />
          )}
        </section>
      </div>
    </div>
  )
}
