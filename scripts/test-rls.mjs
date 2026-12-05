/*
  Pruebas de seguridad de la base de datos: npm run test:db
  Ejecuta supabase/schema.sql y seed.sql en PGlite (PostgreSQL dentro de Node,
  sin instalar nada) e intenta saltarse las reglas como lo haría un atacante:
  cambiar precios, hacerse admin, ver pedidos ajenos, marcar pedidos como pagados…
  Primero imita lo mínimo que Supabase trae de serie (roles, auth.uid(), storage).
*/
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const dir = fileURLToPath(new URL('..', import.meta.url))
const db = new PGlite()

// Imitación mínima de lo que Supabase ya trae de serie.
await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth; create schema storage;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant all on storage.objects to anon, authenticated;
  grant usage on schema auth, storage to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated;
  -- Como en los proyectos nuevos de Supabase: sin permisos por defecto sobre las tablas.
`)
await db.exec(readFileSync(`${dir}/supabase/schema.sql`, 'utf8'))
await db.exec(readFileSync(`${dir}/supabase/permisos.sql`, 'utf8'))
await db.exec(readFileSync(`${dir}/supabase/seed.sql`, 'utf8'))

const results = []
async function as(role, uid, sql) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false); set role ${role};`)
  try { const r = await db.query(sql); return { ok: true, rows: r.rows, affected: r.affectedRows } }
  catch (e) { return { ok: false, error: e.message } }
  finally { await db.exec('reset role') }
}
function check(name, cond, detail) { results.push(`${cond ? 'OK  ' : 'FALLA'} ${name}${cond ? '' : ' → ' + JSON.stringify(detail)}`) }

const [{ id: cliente }] = (await db.query(`insert into auth.users (email, raw_user_meta_data) values ('a@x.es', '{"full_name":"Ana"}') returning id`)).rows
const [{ id: otro }] = (await db.query(`insert into auth.users (email) values ('b@x.es') returning id`)).rows
const [{ id: admin }] = (await db.query(`insert into auth.users (email) values ('admin@x.es') returning id`)).rows
await db.query(`update public.profiles set role = 'admin' where id = $1`, [admin])

let r = await db.query(`select count(*)::int n from public.profiles where full_name = 'Ana'`)
check('Trigger crea el perfil al registrarse', r.rows[0].n === 1)

r = await as('anon', null, 'select count(*)::int n from public.products'); check('Anónimo ve los 30 productos', r.rows?.[0].n === 30, r)
r = await as('anon', null, `update public.products set price_cents = 1`); check('Anónimo no puede cambiar precios', !r.ok || r.affected === 0, r)
r = await as('authenticated', cliente, `update public.products set price_cents = 1 returning id`); check('Cliente no puede cambiar precios', !r.ok || r.rows.length === 0, r)
r = await as('authenticated', cliente, `update public.profiles set role = 'admin' where id = '${cliente}'`); check('Cliente no puede hacerse admin', !r.ok, r)
r = await as('authenticated', cliente, `update public.profiles set full_name = 'Ana G.' where id = '${cliente}' returning id`); check('Cliente puede cambiar su nombre', r.ok && r.rows.length === 1, r)
r = await as('authenticated', cliente, `update public.profiles set full_name = 'X' where id = '${otro}' returning id`); check('Cliente no cambia el perfil de otro', !r.ok || r.rows.length === 0, r)
r = await as('authenticated', cliente, `select count(*)::int n from public.profiles`); check('Cliente solo ve su perfil', r.rows?.[0].n === 1, r)
r = await as('authenticated', cliente, `insert into public.orders (user_id, email, subtotal_cents, shipping_cents, total_cents) values ('${cliente}', 'a@x.es', 1, 0, 1)`); check('Cliente no puede crear pedidos desde el navegador', !r.ok, r)

// Pedidos creados por el servidor (superusuario aquí; service_role en Supabase).
const prod = (await db.query(`select id, stock, price_cents from public.products where slug = 'taladro-percutor-750w'`)).rows[0]
const [{ id: pedidoA }] = (await db.query(`insert into public.orders (user_id, email, subtotal_cents, shipping_cents, total_cents) values ($1, 'a@x.es', 11990, 0, 11990) returning id`, [cliente])).rows
await db.query(`insert into public.order_items (order_id, product_id, product_name, unit_price_cents, quantity) values ($1, $2, 'Taladro', $3, 2)`, [pedidoA, prod.id, prod.price_cents])
const [{ id: pedidoB }] = (await db.query(`insert into public.orders (user_id, email, subtotal_cents, shipping_cents, total_cents) values ($1, 'b@x.es', 100, 0, 100) returning id`, [otro])).rows

r = await as('authenticated', cliente, `select id from public.orders`); check('Cliente solo ve sus pedidos', r.rows?.length === 1 && r.rows[0].id === pedidoA, r)
r = await as('authenticated', cliente, `select count(*)::int n from public.order_items`); check('Cliente solo ve sus líneas de pedido', r.rows?.[0].n === 1, r)
r = await as('anon', null, `select count(*)::int n from public.orders`); check('Anónimo no ve pedidos', !r.ok || r.rows[0].n === 0, r)
r = await as('authenticated', cliente, `update public.orders set status = 'entregado' returning id`); check('Cliente no cambia el estado de su pedido', !r.ok || r.rows.length === 0, r)
r = await as('authenticated', cliente, `select public.mark_order_paid('${pedidoA}', 'cs_test')`); check('Cliente no puede marcar un pedido como pagado', !r.ok, r)
r = await as('anon', null, `select public.mark_order_paid('${pedidoA}', 'cs_test')`); check('Anónimo no puede marcar un pedido como pagado', !r.ok, r)

r = await as('service_role', null, `select public.mark_order_paid('${pedidoA}', 'cs_test_1') as done`); check('Servidor marca el pedido como pagado', r.rows?.[0].done === true, r)
let stock = (await db.query(`select stock from public.products where id = $1`, [prod.id])).rows[0].stock
check('El stock baja en 2 al pagar', stock === prod.stock - 2, { antes: prod.stock, despues: stock })
r = await as('service_role', null, `select public.mark_order_paid('${pedidoA}', 'cs_test_1') as done`); check('Aviso repetido de Stripe no descuenta dos veces', r.rows?.[0].done === false, r)
stock = (await db.query(`select stock from public.products where id = $1`, [prod.id])).rows[0].stock
check('…y el stock sigue igual', stock === prod.stock - 2, stock)

r = await as('authenticated', admin, `select count(*)::int n from public.orders`); check('Admin ve todos los pedidos', r.rows?.[0].n === 2, r)
r = await as('authenticated', admin, `update public.orders set status = 'enviado' where id = '${pedidoA}' returning id`); check('Admin cambia el estado', r.ok && r.rows.length === 1, r)
r = await as('authenticated', admin, `update public.orders set total_cents = 0 where id = '${pedidoA}'`); check('Admin no puede cambiar importes', !r.ok, r)
r = await as('authenticated', admin, `update public.products set price_cents = 6495, active = false where slug = 'taladro-percutor-750w' returning id`); check('Admin edita y oculta productos', r.ok && r.rows.length === 1, r)
r = await as('anon', null, `select count(*)::int n from public.products`); check('Producto oculto no se ve en la tienda', r.rows?.[0].n === 29, r)
r = await as('authenticated', admin, `select count(*)::int n from public.products`); check('…pero el admin sí lo ve', r.rows?.[0].n === 30, r)
r = await as('authenticated', cliente, `insert into storage.objects (bucket_id, name) values ('productos', 'x.webp')`); check('Cliente no sube fotos', !r.ok, r)
r = await as('authenticated', admin, `insert into storage.objects (bucket_id, name) values ('productos', 'x.webp')`); check('Admin sube fotos', r.ok, r)

// ---------- Cuenta demo (pública) y restauración nocturna ----------
const [{ id: demo }] = (await db.query(`insert into auth.users (email) values ('demo@x.es') returning id`)).rows
await db.query(`update public.profiles set role = 'demo' where id = $1`, [demo])
const [{ id: pedidoInvitado }] = (await db.query(`insert into public.orders (user_id, email, status, subtotal_cents, shipping_cents, total_cents, paid_at) values (null, 'invitado@correo.es', 'pagado', 500, 0, 500, now()) returning id`)).rows

r = await as('authenticated', demo, `select email from public.admin_orders() where id = '${pedidoInvitado}'`); check('Demo ve los correos ocultos', r.rows?.[0]?.email === 'i•••@correo.es', r)
r = await as('authenticated', admin, `select email from public.admin_orders() where id = '${pedidoInvitado}'`); check('Admin real ve el correo completo', r.rows?.[0]?.email === 'invitado@correo.es', r)
r = await as('authenticated', demo, `select count(*)::int n from public.orders`); check('Demo no lee la tabla de pedidos directamente', r.rows?.[0].n === 0, r)
r = await as('authenticated', demo, `select count(*)::int n from public.profiles`); check('Demo no ve perfiles ajenos', r.rows?.[0].n === 1, r)
r = await as('authenticated', cliente, `select * from public.admin_orders()`); check('Cliente no puede usar admin_orders', !r.ok, r)
r = await as('authenticated', demo, `select public.admin_set_order_status('${pedidoInvitado}', 'enviado')`); check('Demo cambia el estado de un pedido', r.ok, r)
r = await as('authenticated', demo, `select public.admin_set_order_status('${pedidoInvitado}', 'pendiente')`); check('Nadie puede devolver un pedido a «pendiente»', !r.ok, r)
r = await as('authenticated', cliente, `select public.admin_set_order_status('${pedidoA}', 'entregado')`); check('Cliente no cambia estados con la función', !r.ok, r)
r = await as('authenticated', demo, `insert into storage.objects (bucket_id, name) values ('productos', 'demo.webp')`); check('Demo no sube fotos', !r.ok, r)
r = await as('authenticated', demo, `update public.categories set name = 'X' returning id`); check('Demo no cambia categorías', !r.ok || r.rows.length === 0, r)
r = await as('authenticated', demo, `select public.save_demo_baseline()`); check('Demo no puede guardar el punto de restauración', !r.ok, r)
r = await as('authenticated', admin, `select public.save_demo_baseline() as n`); check('Admin guarda el punto de restauración', r.rows?.[0]?.n === 30, r)

// La demo hace destrozos…
const precioMartillo = (await db.query(`select price_cents from public.products where slug = 'martillo-carpintero-500g'`)).rows[0].price_cents
r = await as('authenticated', demo, `update public.products set price_cents = 1, name = 'Hackeado' where slug = 'martillo-carpintero-500g' returning id`); check('Demo edita productos', r.ok && r.rows.length === 1, r)
r = await as('authenticated', demo, `delete from public.products where slug = 'regleta-5-enchufes' returning id`); check('Demo borra productos', r.ok && r.rows.length === 1, r)
r = await as('authenticated', demo, `insert into public.products (slug, name, brand, category_id, price_cents) values ('producto-demo', 'Producto demo', 'X', 1, 100) returning id`); check('Demo crea productos', r.ok && r.rows.length === 1, r)
r = await as('authenticated', demo, `update public.products set slug = 'cambiado' where slug = 'nivel-aluminio-60cm' returning id`)
await db.query(`insert into public.orders (user_id, email, subtotal_cents, shipping_cents, total_cents) values ($1, 'demo@x.es', 1, 0, 1)`, [demo])
r = await as('authenticated', demo, `select public.reset_demo()`); check('Demo no puede lanzar la restauración', !r.ok, r)
r = await as('authenticated', cliente, `select public.reset_demo()`); check('Cliente no puede lanzar la restauración', !r.ok, r)

// …y la restauración nocturna (pg_cron, sin usuario) lo deja todo como estaba.
r = await as('postgres', null, `select public.reset_demo()`); check('La restauración se ejecuta', r.ok, r)
r = await db.query(`select name, price_cents from public.products where slug = 'martillo-carpintero-500g'`); check('Restaura nombre y precio', r.rows[0]?.name === 'Martillo de carpintero 500 g' && r.rows[0]?.price_cents === precioMartillo, r.rows)
r = await db.query(`select count(*)::int n from public.products where slug = 'regleta-5-enchufes'`); check('Restaura los productos borrados', r.rows[0].n === 1)
r = await db.query(`select count(*)::int n from public.products where slug in ('producto-demo', 'cambiado')`); check('Quita los productos creados y los slugs cambiados', r.rows[0].n === 0)
r = await db.query(`select count(*)::int n from public.products`); check('El catálogo vuelve a 30 productos', r.rows[0].n === 30, r.rows)
r = await db.query(`select count(*)::int n from public.orders where user_id is null or user_id = $1`, [demo]); check('Borra pedidos de invitados y de la demo', r.rows[0].n === 0, r.rows)
r = await db.query(`select count(*)::int n from public.orders where id = $1`, [pedidoA]); check('Conserva los pedidos de clientes registrados', r.rows[0].n === 1)

r = await db.query(`select count(*)::int n from pg_tables where schemaname = 'public' and not rowsecurity`); check('RLS activado en todas las tablas', r.rows[0].n === 0, r.rows)

console.log(results.join('\n'))
const failed = results.filter((line) => line.startsWith('FALLA')).length
console.log(failed ? `\n${failed} prueba(s) fallida(s)` : `\nLas ${results.length} pruebas pasan.`)
process.exit(failed ? 1 : 0)
