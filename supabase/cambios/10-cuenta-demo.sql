-- =============================================================================
-- Cambio del paso 10: cuenta demo y restauración nocturna.
-- Para una base de datos que YA existe (la de Raúl). Una instalación nueva no
-- lo necesita: schema.sql y permisos.sql ya incluyen todo esto.
-- Ejecutar una sola vez en el SQL Editor.
-- =============================================================================

alter table public.profiles drop constraint profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('customer', 'admin', 'demo'));

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'demo'));
$$;

create function public.is_real_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

drop policy "Admin gestiona categorías" on public.categories;
create policy "Admin gestiona categorías" on public.categories
  for all to authenticated using (public.is_real_admin()) with check (public.is_real_admin());

drop policy "Ver mi perfil" on public.profiles;
create policy "Ver mi perfil" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_real_admin());

drop policy "Ver mis pedidos" on public.orders;
create policy "Ver mis pedidos" on public.orders
  for select to authenticated using (user_id = auth.uid() or public.is_real_admin());
drop policy "Admin cambia el estado" on public.orders;
create policy "Admin cambia el estado" on public.orders
  for update to authenticated using (public.is_real_admin()) with check (public.is_real_admin());

drop policy "Ver líneas de mis pedidos" on public.order_items;
create policy "Ver líneas de mis pedidos" on public.order_items
  for select to authenticated using (
    exists (select 1 from public.orders o
            where o.id = order_id and (o.user_id = auth.uid() or public.is_real_admin()))
  );

drop policy "Admin sube fotos" on storage.objects;
create policy "Admin sube fotos" on storage.objects
  for insert to authenticated with check (bucket_id = 'productos' and public.is_real_admin());
drop policy "Admin cambia fotos" on storage.objects;
create policy "Admin cambia fotos" on storage.objects
  for update to authenticated using (bucket_id = 'productos' and public.is_real_admin());
drop policy "Admin borra fotos" on storage.objects;
create policy "Admin borra fotos" on storage.objects
  for delete to authenticated using (bucket_id = 'productos' and public.is_real_admin());

-- -----------------------------------------------------------------------------
-- Cuenta demo y restauración nocturna
-- -----------------------------------------------------------------------------

-- Pedidos para el panel. La cuenta demo ve los correos ocultos (r•••@gmail.com):
-- es una cuenta pública y no debe ver datos de otros visitantes.
create function public.admin_orders(p_status public.order_status default null)
returns table (
  id uuid,
  status public.order_status,
  email text,
  total_cents integer,
  created_at timestamptz,
  paid_at timestamptz,
  items json
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not public.is_admin() then
    raise exception 'Solo administradores' using errcode = '42501';
  end if;

  return query
    select
      o.id,
      o.status,
      case
        when public.is_real_admin() or o.email = '' then o.email
        else left(o.email, 1) || '•••@' || split_part(o.email, '@', 2)
      end,
      o.total_cents,
      o.created_at,
      o.paid_at,
      coalesce(
        (select json_agg(json_build_object(
                  'id', i.id, 'product_name', i.product_name,
                  'quantity', i.quantity, 'unit_price_cents', i.unit_price_cents) order by i.id)
           from public.order_items i
          where i.order_id = o.id),
        '[]'::json)
    from public.orders o
    where p_status is null or o.status = p_status
    order by o.created_at desc
    limit 200;
end;
$$;

-- Cambiar el estado de un pedido (admin y demo). «Pendiente» solo lo pone el servidor.
create function public.admin_set_order_status(p_order_id uuid, p_status public.order_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Solo administradores' using errcode = '42501';
  end if;
  if p_status = 'pendiente' then
    raise exception 'Estado no permitido' using errcode = '22023';
  end if;
  update public.orders set status = p_status where id = p_order_id and status <> 'pendiente';
end;
$$;

-- Punto de restauración: copia del catálogo tal y como debe quedar cada noche.
-- Sin políticas RLS: nadie las lee desde fuera, solo las funciones de abajo.
create table public.demo_baseline_products (like public.products including all);
create table public.demo_baseline_images (like public.product_images including all);
alter table public.demo_baseline_products enable row level security;
alter table public.demo_baseline_images enable row level security;

-- Guarda el catálogo actual como punto de restauración. Solo el admin real.
create function public.save_demo_baseline()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved integer;
begin
  if not public.is_real_admin() then
    raise exception 'Solo el administrador' using errcode = '42501';
  end if;
  -- «where true»: Supabase rechaza DELETE sin WHERE como protección.
  delete from public.demo_baseline_images where true;
  delete from public.demo_baseline_products where true;
  insert into public.demo_baseline_products select * from public.products;
  insert into public.demo_baseline_images select * from public.product_images;
  select count(*) into saved from public.demo_baseline_products;
  return saved;
end;
$$;

-- Devuelve la tienda al punto de restauración. La llama pg_cron cada noche
-- (sin usuario) o el admin real desde el panel.
create function public.reset_demo()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.is_real_admin() then
    raise exception 'Solo el administrador' using errcode = '42501';
  end if;
  if not exists (select 1 from public.demo_baseline_products) then
    raise exception 'No hay punto de restauración: guárdalo antes desde el panel.';
  end if;

  -- Pedidos de prueba: de invitados, de la cuenta demo y pagos abandonados.
  -- Los pedidos de clientes registrados se conservan.
  delete from public.orders
   where user_id is null
      or user_id in (select p.id from public.profiles p where p.role = 'demo')
      or (status = 'pendiente' and created_at < now() - interval '1 day');

  -- Catálogo: fuera lo que no estaba, y lo demás vuelve a sus valores.
  delete from public.product_images where true;
  delete from public.products where id not in (select b.id from public.demo_baseline_products b);
  -- Slugs temporales para que no choquen si la demo los intercambió.
  update public.products set slug = id::text where true;
  insert into public.products select * from public.demo_baseline_products
  on conflict (id) do update set
    slug = excluded.slug, name = excluded.name, brand = excluded.brand,
    category_id = excluded.category_id, description = excluded.description,
    specs = excluded.specs, price_cents = excluded.price_cents, stock = excluded.stock,
    featured = excluded.featured, active = excluded.active,
    created_at = excluded.created_at, updated_at = excluded.updated_at;
  insert into public.product_images select * from public.demo_baseline_images;

  update public.profiles set full_name = 'Administrador demo' where role = 'demo';
end;
$$;

-- Permisos de las funciones nuevas (igual que en permisos.sql)
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_real_admin() to anon, authenticated;
grant execute on function public.mark_order_paid(uuid, text) to service_role;
grant execute on function public.admin_orders(public.order_status) to authenticated;
grant execute on function public.admin_set_order_status(uuid, public.order_status) to authenticated;
grant execute on function public.save_demo_baseline() to authenticated;
grant execute on function public.reset_demo() to authenticated;
grant all on all tables in schema public to service_role;
