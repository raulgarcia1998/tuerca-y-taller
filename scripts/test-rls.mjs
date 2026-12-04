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
  grant usage on schema public, auth, storage to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`)
await db.exec(readFileSync(`${dir}/supabase/schema.sql`, 'utf8'))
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

r = await db.query(`select count(*)::int n from pg_tables where schemaname = 'public' and not rowsecurity`); check('RLS activado en todas las tablas', r.rows[0].n === 0, r.rows)

console.log(results.join('\n'))
const failed = results.filter((line) => line.startsWith('FALLA')).length
console.log(failed ? `\n${failed} prueba(s) fallida(s)` : `\nLas ${results.length} pruebas pasan.`)
process.exit(failed ? 1 : 0)
