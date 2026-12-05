# Tienda de ferretería — proyecto de portfolio de Raúl García Segura

Tienda online de demostración (estilo gran superficie de bricolaje) para el portfolio de Raúl,
desarrollador web junior que busca su primer empleo. Público: reclutadores técnicos.
Cuando esté publicada, se añade como «Proyecto 02» en el portfolio (`../portfolio/src/data/projects.js`).

**Fuente de verdad: [docs/BRIEF.md](docs/BRIEF.md).** Léelo antes de diseñar o programar.
Si el brief está sin rellenar, ayuda a Raúl a completarlo antes de escribir código.

## Stack (confirmado)
- React + Vite, JavaScript (no TypeScript)
- Supabase: base de datos PostgreSQL, usuarios e imágenes
- Stripe en modo test para el pago
- Deploy: Vercel

## Comandos
- `npm run dev`: servidor de desarrollo · `npm run build`: versión de producción
- `npm run seed`: regenera `supabase/seed.sql` desde `src/data/catalog.js` (el catálogo se edita solo ahí)
- `npm run test:db`: prueba el esquema, los permisos y las reglas RLS en PGlite (sin Supabase)
- Base de datos nueva: ejecutar en el SQL Editor `schema.sql` → `permisos.sql` → `seed.sql` → (guardar punto de restauración en el panel) → `cron.sql`. Los proyectos nuevos de Supabase no dan permisos por defecto: todo GRANT va en `permisos.sql`. Los cambios a una BD ya existente van en `supabase/cambios/`
- `npm run demo:create`: crea la cuenta de administrador demo (`DEMO_ADMIN_EMAIL`)

## Contenido
- Todo en español, tono profesional y directo
- Es una tienda de demostración y debe indicarse en la propia web: no puede parecer una tienda real ni cobrar dinero
- Sin marcas ajenas: ni el nombre, ni el logo, ni las fotos de Leroy Merlin u otras tiendas. Imágenes propias o con licencia (Unsplash, Pexels)
- Los productos y precios son inventados pero coherentes. Si falta un dato, dejar un `TODO:` y avisar

## Seguridad (no negociable)
- Las claves (Supabase, Stripe) van en `.env`, que nunca se sube a git
- La clave secreta de Stripe y la secreta de Supabase (`sb_secret_`) nunca en el código del navegador: solo en `server/` y `api/`, sin prefijo `VITE_`
- Supabase con Row Level Security activado en todas las tablas

## Calidad (no negociable)
- Mobile first; probar a 375px y a 1440px
- HTML semántico, contraste AA, navegable con teclado, `alt` en todas las imágenes
- Lighthouse ≥ 90 en móvil. Imágenes en AVIF/WebP con tamaño explícito
- Respetar `prefers-reduced-motion`

## Forma de trabajar
- Pasos pequeños: una funcionalidad cada vez, comprobada en el navegador antes de pasar a la siguiente
- Raúl vuelve a programar tras unos meses y está aprendiendo a trabajar con IA: explica brevemente las decisiones no obvias, y los pasos en webs externas (Supabase, Stripe, Vercel) clic a clic
- Commit al cerrar cada paso, cuando Raúl lo apruebe
- **Mantener «Estado actual» al día:** al cerrar cada paso (al hacer commit), actualiza la sección de abajo. Cambia lo que ya no sea cierto en vez de añadir líneas, y que quepa en una pantalla

## Estado actual
_Última actualización: 05-12-2026_

**Publicado:** https://tuerca-y-taller.vercel.app · repo público https://github.com/raulgarcia1998/tuerca-y-taller (`main`; `git push` publica en Vercel). Lighthouse móvil 100 en las 4 categorías.
**Hecho:** pasos 1–11. Catálogo, cuentas, pago de prueba con Stripe (con webhook en producción), «Mis pedidos», panel `/admin`, cuenta demo pública con restauración nocturna (pg_cron, 04:00 UTC). 52 pruebas de BD.
**Variables en Vercel:** las 5 del `.env` + `STRIPE_WEBHOOK_SECRET` (secreto del destino de Stripe; si se regenera, actualizarlo en Vercel y volver a publicar).
**Pendiente:** fotos reales (originales en `fotos/`, fuera de git; confirmar licencia y créditos; después «Guardar punto de restauración»); cancelar un pedido no repone stock.
