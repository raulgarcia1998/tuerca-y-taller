-- =============================================================================
-- Tuerca & Taller · Esquema de la base de datos (Supabase / PostgreSQL)
--
-- Cómo usarlo: Supabase → SQL Editor → New query → pegar este archivo → Run.
-- Después, en el mismo orden y cada uno en su consulta: permisos.sql y seed.sql.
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
  -- demo = administrador de demostración (cuenta pública para reclutadores)
  role       text not null default 'customer' check (role in ('customer', 'admin', 'demo')),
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

-- ¿El usuario que hace la petición puede usar el panel? (admin o cuenta demo)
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
    where id = auth.uid() and role in ('admin', 'demo')
  );
$$;

-- ¿Es el administrador de verdad (no la cuenta demo)? Para lo delicado:
-- datos personales de clientes, subir fotos y categorías.
create function public.is_real_admin()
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
  for all to authenticated using (public.is_real_admin()) with check (public.is_real_admin());

create policy "Productos activos visibles para todos" on public.products
  for select to anon, authenticated using (active or public.is_admin());
create policy "Admin gestiona productos" on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Imágenes visibles para todos" on public.product_images
  for select to anon, authenticated using (true);
create policy "Admin gestiona imágenes" on public.product_images
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Perfiles: cada uno ve el suyo; el admin (no la demo) ve todos.
create policy "Ver mi perfil" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_real_admin());
create policy "Editar mi perfil" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Pedidos: el cliente ve los suyos; el admin ve todos y cambia el estado.
-- La cuenta demo no lee la tabla directamente (vería correos de clientes):
-- usa admin_orders() y admin_set_order_status(), más abajo.
-- No hay política de INSERT: los pedidos los crea solo el servidor.
create policy "Ver mis pedidos" on public.orders
  for select to authenticated using (user_id = auth.uid() or public.is_real_admin());
create policy "Admin cambia el estado" on public.orders
  for update to authenticated using (public.is_real_admin()) with check (public.is_real_admin());

create policy "Ver líneas de mis pedidos" on public.order_items
  for select to authenticated using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or public.is_real_admin())
    )
  );

-- -----------------------------------------------------------------------------
-- Storage: bucket público «productos» para las fotos
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('productos', 'productos', true)
on conflict (id) do nothing;

-- Solo el admin real toca archivos: la cuenta demo es pública y podría subir
-- imágenes ofensivas que se verían en la tienda.
create policy "Admin sube fotos" on storage.objects
  for insert to authenticated with check (bucket_id = 'productos' and public.is_real_admin());
create policy "Admin cambia fotos" on storage.objects
  for update to authenticated using (bucket_id = 'productos' and public.is_real_admin());
create policy "Admin borra fotos" on storage.objects
  for delete to authenticated using (bucket_id = 'productos' and public.is_real_admin());
-- Storage exige poder LISTAR un archivo para borrarlo (sin esto, borrar no da
-- error pero no borra nada). Las fotos ya se ven por su URL pública: esto solo
-- deja al admin listarlas.
create policy "Admin lista fotos" on storage.objects
  for select to authenticated using (bucket_id = 'productos' and public.is_admin());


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
