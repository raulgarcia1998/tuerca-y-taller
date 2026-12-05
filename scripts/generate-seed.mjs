/*
  Genera supabase/seed.sql a partir de src/data/catalog.js.
  Uso: npm run seed
  Así el catálogo se escribe en un solo sitio y la base de datos no se desincroniza.
*/
import { writeFileSync } from 'node:fs'
import { categories, products } from '../src/data/catalog.js'

const q = (text) => `'${String(text).replaceAll("'", "''")}'`

const lines = [
  '-- Generado por scripts/generate-seed.mjs a partir de src/data/catalog.js. No editar a mano.',
  '-- Ejecutar en Supabase (SQL Editor) después de schema.sql y permisos.sql.',
  '',
  'begin;',
  '',
  'insert into public.categories (slug, name, description, icon, position) values',
  categories
    .map((c, i) => `  (${q(c.slug)}, ${q(c.name)}, ${q(c.description)}, ${q(c.icon)}, ${i})`)
    .join(',\n') + ';',
  '',
  'insert into public.products (slug, name, brand, category_id, description, specs, price_cents, stock, featured) values',
  products
    .map(
      (p) =>
        `  (${q(p.slug)}, ${q(p.name)}, ${q(p.brand)}, (select id from public.categories where slug = ${q(p.category)}), ` +
        `${q(p.description)}, ${q(JSON.stringify(p.specs))}::jsonb, ${p.priceCents}, ${p.stock}, ${Boolean(p.featured)})`,
    )
    .join(',\n') + ';',
  '',
  '-- TODO: imágenes (product_images) cuando estén elegidas las fotos.',
  '',
  'commit;',
  '',
]

writeFileSync(new URL('../supabase/seed.sql', import.meta.url), lines.join('\n'))
console.log(`seed.sql generado: ${categories.length} categorías y ${products.length} productos.`)
