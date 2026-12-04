# Brief de la tienda

> Fuente de verdad del proyecto. Claude lo leerá antes de diseñar o programar.
> Frases cortas y reales. Si algo no lo sabes aún, déjalo vacío.
> Lo marcado como *(propuesta)* lo ha sugerido Claude: confírmalo o cámbialo.

## 1. Concepto
- Nombre de la tienda: **Tuerca & Taller**
- Qué es en una frase: tienda online de ferretería y bricolaje, con panel para que el dueño gestione productos, pedidos y stock.
- ¿Inventada o para un negocio real?: inventada. Es una tienda de demostración y lo dice en la propia web (aviso fijo: «Tienda de demostración. No se vende nada ni se cobra dinero real»).

## 2. Objetivo
- Es un proyecto para mi portfolio. Lo que quiero que vea un reclutador al abrirla:
  - Una tienda completa y creíble hecha de cero: catálogo, carrito, pago, cuentas y panel de administración.
  - Que puede probarlo todo en 2 minutos sin registrarse: tarjeta de prueba de Stripe visible en el pago y un botón «Entrar como administrador (demo)». *(propuesta)*
  - Que está bien hecha por dentro: rápida en móvil, accesible y segura (RLS en la base de datos, claves fuera del navegador).
- Lo que más quiero aprender o demostrar con ella: base de datos relacional, login y roles (cliente / administrador), pagos con Stripe y un panel de gestión.

## 3. Catálogo
- Categorías *(propuesta)*: herramientas eléctricas, herramientas manuales, tornillería y fijación, pintura, fontanería, electricidad, jardín.
- ¿Cuántos productos al principio?: 30 (4–5 por categoría). Marcas inventadas, precios coherentes.
- Imágenes: Unsplash / Pexels (con licencia libre), convertidas a AVIF/WebP.

## 4. Lo que puede hacer el cliente
Marca con [x] lo que quieres en la primera versión:
- [x] Ver catálogo por categorías
- [x] Filtrar (precio, marca, categoría…) y ordenar
- [x] Buscador
- [x] Ficha de producto con varias fotos
- [x] Carrito que se guarda al recargar
- [x] Crear cuenta e iniciar sesión
- [x] Pago de prueba (Stripe en modo test, sin dinero real)
- [x] Historial de pedidos
- Otras ideas:

## 5. Panel de administración
- ¿Quieres un panel para añadir, editar y borrar productos?: sí, con subida de fotos.
- ¿Gestión de pedidos y stock?: sí. Ver pedidos y cambiar su estado (pagado → enviado → entregado). El stock baja solo al confirmarse un pago y se avisa cuando queda poco.
- Acceso demo para reclutadores *(propuesta)*: una cuenta de administrador demo compartida. Los datos se restauran solos cada noche para que nadie pueda dejar la tienda rota.

## 6. Estilo visual
- Referencia: leroymerlin.es, **solo como estructura de gran superficie de bricolaje**: buscador grande siempre visible, menú por categorías, filtros laterales en el listado, tarjetas de producto con precio claro y botón de añadir. Nada de su nombre, logo, fotos ni identidad visual.
- Tono: moderno y profesional.
- Colores con los que la imaginas: blanco de fondo y verde bosque (oscuro, tirando a azulado) como color principal. Tiene que distinguirse del verde de la referencia.
- Lo que NO quieres *(propuesta)*: que parezca una copia de la referencia ni una plantilla genérica.

## 7. Prioridades
- Si solo hubiera tiempo para 3 cosas *(propuesta)*: 1) compra completa de principio a fin (catálogo → carrito → pago de prueba), 2) panel de administración, 3) calidad en móvil (rápida y accesible).
- ¿Fecha en la que te gustaría tenerla publicada?: sin fecha fija.
