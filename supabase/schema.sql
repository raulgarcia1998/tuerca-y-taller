-- =============================================================================
-- Tuerca & Taller · Esquema de la base de datos (Supabase / PostgreSQL)
--
-- Cómo usarlo: Supabase → SQL Editor → New query → pegar este archivo → Run.
-- Después, en otra consulta, pegar seed.sql (los productos) → Run.
--
-- Seguridad: TODAS las tablas tienen Row Level Security (RLS) activado.
-- Con RLS, la clave pública (anon) que va en el navegador solo puede hacer lo
-- que permiten las políticas de abajo. Lo delicado (crear pedidos, marcarlos
-- como pagados, bajar el stock) solo lo hace el servidor con la clave
-- service_role, que nunca llega al navegador.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- Tablas
-- -----------------------------------------------------------------------------

create table public.categories (
  id          smallint generated always as identity primary key,
  slug        text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name        text not null,
  description text not null default '',
  icon        text not null default 'wrench',
  position    smallint not null default 0
);

create table public.products (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name        text not null,
  brand       text not null,
  category_id smallint not null references public.categories (id) on delete restrict,
  description text not null default '',
  specs       jsonb not null default '[]'::jsonb,        -- [["Potencia", "750 W"], ...]
  price_cents integer not null check (price_cents > 0),  -- céntimos: 5995 = 59,95 €
  stock       integer not null default 0 check (stock >= 0),
  featured    boolean not null default false,
  active      boolean not null default true,             -- false = oculto en la tienda
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index products_category_id_idx on public.products (category_id);

create table public.product_images (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  path       text not null,           -- ruta dentro del bucket «productos» de Storage
  alt        text not null,           -- texto alternativo: obligatorio
  width      integer not null check (width > 0),
  height     integer not null check (height > 0),
  position   smallint not null default 0
);

create index product_images_product_id_idx on public.product_images (product_id);

-- Un perfil por usuario. El rol decide si puede entrar al panel de administración.
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text,
  role       text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

create type public.order_status as enum ('pendiente', 'pagado', 'enviado', 'entregado', 'cancelado');

create table public.orders (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references auth.users (id) on delete set null,
  email             text not null,
  status            public.order_status not null default 'pendiente',
  subtotal_cents    integer not null check (subtotal_cents >= 0),
  shipping_cents    integer not null check (shipping_cents >= 0),
  total_cents       integer not null check (total_cents >= 0),
  stripe_session_id text unique,
  created_at        timestamptz not null default now(),
  paid_at           timestamptz,
  updated_at        timestamptz not null default now()
);

create index orders_user_id_idx on public.orders (user_id);

-- Las líneas guardan nombre y precio del momento de la compra: si mañana
-- cambia el precio del producto, el pedido antiguo no cambia.
create table public.order_items (
  id               bigint generated always as identity primary key,
  order_id         uuid not null references public.orders (id) on delete cascade,
  product_id       uuid references public.products (id) on delete set null,
  product_name     text not null,
  unit_price_cents integer not null check (unit_price_cents > 0),
  quantity         integer not null check (quantity > 0)
);

create index order_items_order_id_idx on public.order_items (order_id);


-- -----------------------------------------------------------------------------
-- Funciones y triggers
-- -----------------------------------------------------------------------------

-- ¿El usuario que hace la petición es administrador?
-- «security definer» le deja leer profiles aunque RLS lo limite; search_path
-- vacío evita que alguien la engañe creando tablas con el mismo nombre.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Al registrarse un usuario, se crea su perfil como cliente.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Mantiene updated_at al día.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- Marca un pedido como pagado y descuenta el stock, todo de una vez.
-- La llama el webhook de Stripe (servidor, paso 7). Si Stripe avisa dos veces
-- del mismo pago, la segunda no hace nada: solo cambia pedidos «pendiente».
-- Devuelve true si el pedido se ha marcado ahora.
create function public.mark_order_paid(p_order_id uuid, p_stripe_session_id text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.orders
     set status = 'pagado', paid_at = now(), stripe_session_id = p_stripe_session_id
   where id = p_order_id and status = 'pendiente';

  if not found then
    return false;
  end if;

  -- greatest(0, ...): si dos clientes pagan a la vez la última unidad, el stock
  -- se queda en 0 en vez de fallar (el pago ya está hecho). TODO: avisar al admin.
  update public.products p
     set stock = greatest(0, p.stock - oi.quantity)
    from public.order_items oi
   where oi.order_id = p_order_id and oi.product_id = p.id;

  return true;
end;
$$;

-- Solo el servidor (service_role) puede llamarla, nunca el navegador.
revoke execute on function public.mark_order_paid(uuid, text) from public, anon, authenticated;


-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------

alter table public.categories     enable row level security;
alter table public.products       enable row level security;
alter table public.product_images enable row level security;
alter table public.profiles       enable row level security;
alter table public.orders         enable row level security;
alter table public.order_items    enable row level security;

-- Catálogo: cualquiera lo lee; solo el administrador lo modifica.
create policy "Catálogo visible para todos" on public.categories
  for select to anon, authenticated using (true);
create policy "Admin gestiona categorías" on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Productos activos visibles para todos" on public.products
  for select to anon, authenticated using (active or public.is_admin());
create policy "Admin gestiona productos" on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Imágenes visibles para todos" on public.product_images
  for select to anon, authenticated using (true);
create policy "Admin gestiona imágenes" on public.product_images
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Perfiles: cada uno ve el suyo; el admin ve todos.
create policy "Ver mi perfil" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "Editar mi perfil" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Pedidos: el cliente ve los suyos; el admin ve todos y cambia el estado.
-- No hay política de INSERT: los pedidos los crea solo el servidor.
create policy "Ver mis pedidos" on public.orders
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "Admin cambia el estado" on public.orders
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Ver líneas de mis pedidos" on public.order_items
  for select to authenticated using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
    )
  );

-- Permisos por columna: aunque RLS deje actualizar «mi perfil», un cliente
-- solo puede cambiar su nombre, nunca su rol (si no, podría hacerse admin).
-- Igual con los pedidos: el admin solo cambia el estado, no los importes.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (full_name) on public.profiles to authenticated;

revoke insert, update, delete on public.orders from anon, authenticated;
grant update (status) on public.orders to authenticated;

revoke insert, update, delete on public.order_items from anon, authenticated;


-- -----------------------------------------------------------------------------
-- Storage: bucket público «productos» para las fotos
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('productos', 'productos', true)
on conflict (id) do nothing;

create policy "Admin sube fotos" on storage.objects
  for insert to authenticated with check (bucket_id = 'productos' and public.is_admin());
create policy "Admin cambia fotos" on storage.objects
  for update to authenticated using (bucket_id = 'productos' and public.is_admin());
create policy "Admin borra fotos" on storage.objects
  for delete to authenticated using (bucket_id = 'productos' and public.is_admin());

-- TODO (paso 10): función de restauración nocturna de la demo con pg_cron.
