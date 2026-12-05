/*
  Crear y editar un producto: datos, características y fotos.
  Las fotos se pueden añadir cuando el producto ya existe (necesitan su id).
*/
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Breadcrumbs from '../../components/Breadcrumbs.jsx'
import ErrorMessage from '../../components/ErrorMessage.jsx'
import Field from '../../components/Field.jsx'
import Icon from '../../components/Icon.jsx'
import { usePageTitle } from '../../components/PageTitle.jsx'
import { useAnnounce } from '../../context/AnnouncerContext.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import {
  centsToInput,
  deleteImage,
  deleteProduct,
  getProductForEdit,
  listCategories,
  parseEuros,
  saveProduct,
  slugify,
  updateImageAlt,
  uploadImage,
} from '../../lib/adminApi.js'
import { smallPath } from '../../lib/images.js'
import { supabase } from '../../lib/supabase.js'
import { useAsync } from '../../lib/useAsync.js'
import NotFoundPage from '../NotFoundPage.jsx'

const EMPTY = {
  name: '',
  slug: '',
  brand: '',
  category_id: '',
  description: '',
  price_cents: null,
  stock: 0,
  featured: false,
  active: true,
  specs: [],
  images: [],
}

export default function AdminProductForm() {
  const { id } = useParams()
  const isNew = id === 'nuevo'
  const { data, loading, error } = useAsync(
    () => Promise.all([isNew ? EMPTY : getProductForEdit(id), listCategories()]),
    [id],
  )

  // Mientras carga, nada de datos viejos: al pasar de «nuevo» al producto recién
  // creado, useAsync aún tendría los del formulario vacío.
  if (loading) return <p role="status">Cargando…</p>
  if (error) return <ErrorMessage text="No se ha podido cargar el producto." />
  const [product, categories] = data
  if (!product) return <NotFoundPage title="Producto no encontrado" text="Puede que se haya borrado." />

  // key: al pasar de «nuevo» al producto recién creado, el formulario se reinicia con sus datos.
  return <ProductForm key={id} isNew={isNew} initial={product} categories={categories} />
}

function ProductForm({ isNew, initial, categories }) {
  usePageTitle(isNew ? 'Panel · Nuevo producto' : `Panel · ${initial.name}`)
  const navigate = useNavigate()
  const announce = useAnnounce()
  const { isDemo } = useAuth()

  const [form, setForm] = useState({
    ...initial,
    price: initial.price_cents ? centsToInput(initial.price_cents) : '',
    specs: initial.specs.map(([label, value]) => ({ label, value, key: crypto.randomUUID() })),
  })
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [images, setImages] = useState(initial.images)

  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }))

  function onName(value) {
    set('name', value)
    if (!slugTouched) set('slug', slugify(value))
  }

  function validate() {
    const e = {}
    if (!form.name.trim()) e.name = 'Escribe el nombre.'
    if (!/^[a-z0-9-]+$/.test(form.slug)) e.slug = 'Solo minúsculas, números y guiones.'
    if (!form.brand.trim()) e.brand = 'Escribe la marca.'
    if (!form.category_id) e.category_id = 'Elige una categoría.'
    if (parseEuros(form.price) === null) e.price = 'Precio no válido. Ejemplo: 12,50'
    if (!Number.isInteger(Number(form.stock)) || Number(form.stock) < 0) e.stock = 'Un número entero, 0 o más.'
    return e
  }

  async function onSubmit(e) {
    e.preventDefault()
    const found = validate()
    setErrors(found)
    setFormError('')
    if (Object.keys(found).length) {
      setFormError('Revisa los campos marcados.')
      return
    }
    setSaving(true)
    try {
      const saved = await saveProduct(isNew ? null : initial.id, {
        name: form.name.trim(),
        slug: form.slug,
        brand: form.brand.trim(),
        category_id: Number(form.category_id),
        description: form.description.trim(),
        price_cents: parseEuros(form.price),
        stock: Number(form.stock),
        featured: form.featured,
        active: form.active,
        specs: form.specs.filter((s) => s.label.trim() && s.value.trim()).map((s) => [s.label.trim(), s.value.trim()]),
      })
      announce('Producto guardado')
      if (isNew) navigate(`/admin/productos/${saved.id}`, { replace: true })
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function onDelete() {
    if (!window.confirm(`¿Borrar «${initial.name}»? No se puede deshacer. Si solo quieres quitarlo de la tienda, desmarca «Visible».`)) return
    try {
      await deleteProduct({ ...initial, images }, { keepFiles: isDemo })
      announce('Producto borrado')
      navigate('/admin/productos', { replace: true })
    } catch (err) {
      setFormError(err.message)
    }
  }

  const updateSpec = (key, field, value) =>
    set('specs', form.specs.map((s) => (s.key === key ? { ...s, [field]: value } : s)))

  return (
    <>
      <Breadcrumbs items={[{ label: 'Productos', to: '/admin/productos' }, { label: isNew ? 'Nuevo' : initial.name }]} />
      <div className="admin__title-row">
        <h1>{isNew ? 'Nuevo producto' : 'Editar producto'}</h1>
        {!isNew && initial.active && (
          <Link to={`/producto/${initial.slug}`} className="button button--secondary button--small">
            Ver en la tienda
          </Link>
        )}
      </div>

      <form className="product-form" onSubmit={onSubmit} noValidate>
        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}

        <fieldset className="admin-card">
          <legend>Datos</legend>
          <Field label="Nombre" value={form.name} onChange={(e) => onName(e.target.value)} error={errors.name} required maxLength={120} />
          <Field
            label="Dirección (slug)"
            hint={`Aparece en la URL: /producto/${form.slug || '…'}`}
            value={form.slug}
            onChange={(e) => {
              setSlugTouched(true)
              set('slug', slugify(e.target.value))
            }}
            error={errors.slug}
            required
          />
          <div className="form-row">
            <Field label="Marca" value={form.brand} onChange={(e) => set('brand', e.target.value)} error={errors.brand} required maxLength={60} />
            <div className="field">
              <label htmlFor="category">Categoría</label>
              <div className="field__control">
                <select
                  id="category"
                  value={form.category_id}
                  onChange={(e) => set('category_id', e.target.value)}
                  aria-invalid={errors.category_id ? 'true' : undefined}
                  aria-describedby={errors.category_id ? 'category-error' : undefined}
                >
                  <option value="">Elige una…</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              {errors.category_id && (
                <p id="category-error" className="field__error">
                  {errors.category_id}
                </p>
              )}
            </div>
          </div>
          <div className="form-row">
            <Field label="Precio (€, IVA incluido)" inputMode="decimal" value={form.price} onChange={(e) => set('price', e.target.value)} error={errors.price} required placeholder="12,50" />
            <Field label="Stock (unidades)" type="number" min="0" step="1" value={form.stock} onChange={(e) => set('stock', e.target.value)} error={errors.stock} required />
          </div>
          <div className="field">
            <label htmlFor="description">Descripción</label>
            <div className="field__control">
              <textarea id="description" rows={4} maxLength={1000} value={form.description} onChange={(e) => set('description', e.target.value)} />
            </div>
          </div>
          <label className="check">
            <input type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} />
            Visible en la tienda
          </label>
          <label className="check">
            <input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} />
            Destacado en la portada
          </label>
        </fieldset>

        <fieldset className="admin-card">
          <legend>Características</legend>
          {form.specs.length === 0 && <p className="account__muted">Sin características. Ejemplo: «Potencia» → «750 W».</p>}
          <ul className="specs-editor">
            {form.specs.map((s, i) => (
              <li key={s.key}>
                <Field label={`Característica ${i + 1}`} value={s.label} onChange={(e) => updateSpec(s.key, 'label', e.target.value)} maxLength={60} />
                <Field label={`Valor ${i + 1}`} value={s.value} onChange={(e) => updateSpec(s.key, 'value', e.target.value)} maxLength={120} />
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => set('specs', form.specs.filter((x) => x.key !== s.key))}
                  aria-label={`Quitar característica ${i + 1}`}
                >
                  <Icon name="trash" size={18} />
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="button button--secondary button--small"
            onClick={() => set('specs', [...form.specs, { label: '', value: '', key: crypto.randomUUID() }])}
          >
            <Icon name="plus" size={18} />
            Añadir característica
          </button>
        </fieldset>

        <div className="product-form__actions">
          <button type="submit" className="button button--primary" disabled={saving}>
            {saving ? 'Guardando…' : isNew ? 'Crear producto' : 'Guardar cambios'}
          </button>
          {!isNew && (
            <button type="button" className="button button--link product-form__delete" onClick={onDelete}>
              Borrar producto
            </button>
          )}
        </div>
      </form>

      {isNew ? (
        <p className="admin-card account__muted">Guarda el producto para poder añadirle fotos.</p>
      ) : (
        <ImagesEditor productId={initial.id} productName={form.name} images={images} setImages={setImages} />
      )}
    </>
  )
}

function ImagesEditor({ productId, productName, images, setImages }) {
  const announce = useAnnounce()
  const { isDemo } = useAuth()
  const [file, setFile] = useState(null)
  const [alt, setAlt] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [inputKey, setInputKey] = useState(0)

  const publicUrl = (path) => supabase.storage.from('productos').getPublicUrl(path).data.publicUrl

  async function onUpload(e) {
    e.preventDefault()
    if (!file) return setError('Elige una imagen.')
    if (!alt.trim()) return setError('Describe la foto: es el texto que oyen las personas que usan lector de pantalla.')
    setBusy(true)
    setError('')
    try {
      const nextPosition = images.length ? Math.max(...images.map((i) => i.position)) + 1 : 0
      const image = await uploadImage(productId, file, alt.trim(), nextPosition)
      setImages((list) => [...list, image])
      setFile(null)
      setAlt('')
      setInputKey((k) => k + 1) // vacía el selector de archivo
      announce('Foto subida')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function onDelete(image) {
    if (!window.confirm('¿Borrar esta foto?')) return
    try {
      await deleteImage(image, { keepFiles: isDemo })
      setImages((list) => list.filter((i) => i.id !== image.id))
      announce('Foto borrada')
    } catch (err) {
      setError(err.message)
    }
  }

  async function onAltBlur(image, value) {
    if (value.trim() === image.alt || !value.trim()) return
    try {
      await updateImageAlt(image.id, value.trim())
      setImages((list) => list.map((i) => (i.id === image.id ? { ...i, alt: value.trim() } : i)))
      announce('Descripción guardada')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section className="admin-card" aria-labelledby="fotos-title">
      <h2 id="fotos-title">Fotos</h2>
      <p className="account__muted">
        La primera es la principal. Se convierten a WebP en tu navegador antes de subirse (1200 y 600 px de ancho).
      </p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {images.length > 0 && (
        <ul className="images-editor">
          {images.map((image, i) => (
            <li key={image.id}>
              <img src={publicUrl(smallPath(image.path))} alt="" width={image.width} height={image.height} loading="lazy" />
              <Field
                label={`Descripción de la foto ${i + 1}`}
                defaultValue={image.alt}
                onBlur={(e) => onAltBlur(image, e.target.value)}
                maxLength={200}
              />
              <button type="button" className="button button--link" onClick={() => onDelete(image)}>
                <Icon name="trash" size={18} />
                Borrar foto {i + 1}
              </button>
            </li>
          ))}
        </ul>
      )}
      {isDemo ? (
        <p className="upload account__muted">En la cuenta de demostración no se pueden subir fotos nuevas.</p>
      ) : (
      <form className="upload" onSubmit={onUpload}>
        <div className="field">
          <label htmlFor="photo">Nueva foto (JPG, PNG o WebP)</label>
          <input key={inputKey} id="photo" type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0] ?? null)} />
        </div>
        <Field
          label="Descripción de la foto"
          hint={`Ejemplo: «${productName || 'Taladro'} visto de lado, con la batería puesta».`}
          value={alt}
          onChange={(e) => setAlt(e.target.value)}
          maxLength={200}
        />
        <button type="submit" className="button button--secondary" disabled={busy}>
          {busy ? 'Subiendo…' : 'Subir foto'}
        </button>
      </form>
      )}
    </section>
  )
}
