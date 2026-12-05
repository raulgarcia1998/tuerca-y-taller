# Tuerca & Taller

Tienda online de ferretería y bricolaje **de demostración**, hecha de cero: catálogo, carrito, pago, cuentas de usuario y panel de administración con su base de datos.

No se vende nada ni se cobra dinero real. Los productos, las marcas y los precios son inventados.

**Demo:** [tuerca-y-taller.vercel.app](https://tuerca-y-taller.vercel.app)

## Cómo probarla en 2 minutos

1. **Compra como cliente.** Busca, filtra y añade productos al carrito. Paga con la tarjeta de prueba `4242 4242 4242 4242`, cualquier fecha futura y cualquier CVC.
2. **Entra al panel sin registrarte.** Pulsa «Entrar como administrador (demo)» en la portada. Edita productos, cambia el estado de los pedidos y mira cómo baja el stock. Puedes romper lo que quieras: cada noche la tienda vuelve a su estado original.

## Qué hace

- **Catálogo:** 7 categorías y 30 productos. Filtros por marca, precio y stock, orden y buscador que ignora las tildes. Los filtros viven en la URL, así que se pueden compartir.
- **Ficha de producto:** galería, características, stock en tiempo real y productos relacionados.
- **Carrito:** se guarda al recargar y avisa si pides más unidades de las que hay.
- **Pago:** Stripe Checkout en modo de prueba. El servidor recalcula el precio desde la base de datos, crea el pedido y descuenta el stock al confirmarse el pago.
- **Cuentas:** registro, inicio de sesión y «Mis pedidos».
- **Panel de administración:** resumen de ventas, pedidos con cambio de estado, y productos con alta, edición, borrado y fotos.

## Stack

React 19 + Vite · Supabase (PostgreSQL, Auth, Storage) · Stripe Checkout · Funciones serverless en Vercel · CSS propio, sin frameworks.

## Decisiones técnicas

- **La seguridad está en la base de datos, no en el navegador.** Todas las tablas tienen Row Level Security y permisos por columna. Un cliente no puede cambiar precios, ver pedidos ajenos ni hacerse administrador, aunque modifique el código de la web. Lo comprueban 52 pruebas que intentan saltarse las reglas (`npm run test:db`).
- **El precio lo decide el servidor.** El navegador solo envía qué productos y cuántas unidades. Las funciones de `api/` leen precios y stock de la base de datos, comprueban que el importe pagado en Stripe coincide con el del pedido y marcan el pedido como pagado una sola vez, aunque Stripe repita el aviso.
- **Cuenta demo pública pero acotada.** Entra sin contraseña con un acceso de un solo uso generado en el servidor, así nadie puede cambiarla y dejar fuera al resto. Ve los correos de los clientes ocultos y no puede subir fotos. Una tarea programada (pg_cron) devuelve cada noche el catálogo a un punto de restauración.
- **Imágenes ligeras sin servicios de pago.** Las fotos se convierten a WebP en el navegador, en dos tamaños, antes de subirse. La tienda las sirve con `srcset` y medidas explícitas.
- **El código del panel se descarga aparte** (`React.lazy`): los clientes no lo cargan.

## Calidad

- Lighthouse 100 en móvil (rendimiento, accesibilidad, buenas prácticas y SEO).
- Mobile first, probada a 375 px y a 1440 px.
- HTML semántico, navegable con teclado, contraste AA, avisos para lectores de pantalla y respeto a `prefers-reduced-motion`.

## Ejecutarla en local

Requisitos: Node 22 o superior, un proyecto de Supabase y una cuenta de Stripe en modo de prueba.

```bash
npm install
cp .env.example .env   # y rellena las claves
npm run dev
```

Base de datos: en el SQL Editor de Supabase, ejecuta en orden `supabase/schema.sql`, `supabase/permisos.sql` y `supabase/seed.sql`. Después, `npm run demo:create` crea la cuenta demo. Por último, guarda el punto de restauración desde el panel y ejecuta `supabase/cron.sql`.

`npm run dev` también ejecuta las funciones de `api/`, sin necesidad de la CLI de Vercel (ver `server/vite-api-plugin.js`).

## Estructura

```
api/        Funciones de servidor (Vercel): pago, confirmación, webhook de Stripe y acceso demo
server/     Código solo de servidor: clientes con claves secretas y lógica de pedidos
src/        La web (React)
supabase/   Esquema, permisos, datos iniciales y tarea nocturna
scripts/    Generador del seed, pruebas de la base de datos y alta de la cuenta demo
docs/       Brief del proyecto
```

---

Diseño y desarrollo: [Raúl García Segura](https://raulgarciasegura.vercel.app)
