-- =============================================================================
-- Tuerca & Taller · Permisos de las tablas
--
-- Ejecutar después de schema.sql. Se puede ejecutar varias veces sin problema.
--
-- Supabase protege los datos con dos capas:
--   1. Permisos (GRANT): qué operaciones puede intentar cada rol sobre cada tabla.
--      Los proyectos nuevos no dan ninguno por defecto: los concedemos aquí.
--   2. RLS (en schema.sql): de lo que se puede intentar, qué filas concretas.
-- Roles: anon = visitante sin sesión · authenticated = usuario con sesión
--        service_role = nuestro servidor (nunca el navegador)
-- =============================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Funciones: por defecto, nadie.
revoke execute on all functions in schema public from public, anon, authenticated;
-- is_admin() la usan las políticas RLS, que se evalúan con el rol de quien consulta.
grant execute on function public.is_admin() to anon, authenticated;
-- mark_order_paid() solo el servidor.
grant execute on function public.mark_order_paid(uuid, text) to service_role;
grant execute on function public.is_real_admin() to anon, authenticated;
-- Panel: cada función comprueba dentro quién la llama (admin, demo o nadie).
grant execute on function public.admin_orders(public.order_status) to authenticated;
grant execute on function public.admin_set_order_status(uuid, public.order_status) to authenticated;
grant execute on function public.save_demo_baseline() to authenticated;
grant execute on function public.reset_demo() to authenticated;

-- Catálogo: lectura para todos. Escritura para usuarios con sesión, pero RLS
-- solo la deja pasar si además son administradores.
grant select on public.categories, public.products, public.product_images to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.product_images to authenticated;

-- Perfiles: cada usuario lee el suyo (RLS) y solo puede cambiar su nombre, nunca su rol.
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

-- Pedidos: el cliente lee los suyos (RLS). El admin solo cambia el estado, no los importes.
-- Nadie los crea desde el navegador: lo hace el servidor.
grant select on public.orders, public.order_items to authenticated;
grant update (status) on public.orders to authenticated;

-- Secuencias (los id numéricos automáticos).
grant usage on all sequences in schema public to authenticated, service_role;

-- El servidor puede con todo (además se salta RLS).
grant all on all tables in schema public to service_role;
