/*
  Catálogo de demostración: 7 categorías y 30 productos inventados.
  Marcas inventadas (no existen): Voltra, Ferrox, Anclafix, Cromalia, Hidrel, Lumicab, Verdial
  y la marca propia «T&T Básico».

  Es la fuente de los datos mientras no hay Supabase. El script `npm run seed`
  genera supabase/seed.sql a partir de este archivo, así hay una sola fuente.

  Precios en céntimos (enteros) para no arrastrar errores de decimales.
  Imágenes: de momento son ilustraciones provisionales generadas en el navegador.
  TODO: sustituirlas por fotos de Unsplash/Pexels en AVIF/WebP (se eligen con Raúl).
*/

export const categories = [
  {
    slug: 'herramientas-electricas',
    name: 'Herramientas eléctricas',
    description: 'Taladros, atornilladores, sierras y lijadoras para trabajos de casa y de taller.',
    icon: 'drill',
  },
  {
    slug: 'herramientas-manuales',
    name: 'Herramientas manuales',
    description: 'Martillos, llaves, destornilladores y medición: lo básico de cualquier caja de herramientas.',
    icon: 'wrench',
  },
  {
    slug: 'tornilleria-y-fijacion',
    name: 'Tornillería y fijación',
    description: 'Tornillos, tacos, siliconas y todo lo necesario para fijar y sellar.',
    icon: 'screw',
  },
  {
    slug: 'pintura',
    name: 'Pintura',
    description: 'Pinturas, esmaltes y herramientas para pintar paredes, madera y metal.',
    icon: 'roller',
  },
  {
    slug: 'fontaneria',
    name: 'Fontanería',
    description: 'Grifería, herramientas y recambios para baño y cocina.',
    icon: 'tap',
  },
  {
    slug: 'electricidad',
    name: 'Electricidad',
    description: 'Iluminación LED, regletas, cable y material de comprobación.',
    icon: 'bolt',
  },
  {
    slug: 'jardin',
    name: 'Jardín',
    description: 'Poda, riego y cuidado del césped.',
    icon: 'leaf',
  },
]

const views = ['vista general', 'detalle', 'en uso']
const gallery = (name) => views.map((view) => ({ alt: `${name}, ${view}` }))

const product = (data) => ({ ...data, images: gallery(data.name) })

export const products = [
  // Herramientas eléctricas
  product({
    slug: 'taladro-percutor-750w',
    name: 'Taladro percutor 750 W',
    brand: 'Voltra',
    category: 'herramientas-electricas',
    priceCents: 5995,
    stock: 24,
    featured: true,
    description:
      'Taladro con función de percusión para perforar ladrillo, madera y metal. Portabrocas de 13 mm sin llave y velocidad variable para empezar el agujero con precisión.',
    specs: [
      ['Potencia', '750 W'],
      ['Portabrocas', '13 mm, sin llave'],
      ['Velocidad en vacío', '0–3.000 rpm'],
      ['Peso', '2,1 kg'],
    ],
  }),
  product({
    slug: 'atornillador-bateria-18v',
    name: 'Atornillador a batería 18 V con 2 baterías',
    brand: 'Voltra',
    category: 'herramientas-electricas',
    priceCents: 8990,
    stock: 15,
    featured: true,
    description:
      'Atornillador taladro inalámbrico con dos baterías de litio, cargador y maletín. Embrague de 20 posiciones para no pasar de rosca los tornillos.',
    specs: [
      ['Tensión', '18 V'],
      ['Baterías', '2 × 2,0 Ah, litio'],
      ['Par máximo', '45 Nm'],
      ['Incluye', 'Cargador y maletín'],
    ],
  }),
  product({
    slug: 'amoladora-angular-125mm',
    name: 'Amoladora angular 125 mm 900 W',
    brand: 'Voltra',
    category: 'herramientas-electricas',
    priceCents: 4495,
    stock: 18,
    description:
      'Amoladora para cortar y desbastar metal, cerámica y piedra. Empuñadura lateral en dos posiciones y protector ajustable sin herramientas.',
    specs: [
      ['Potencia', '900 W'],
      ['Diámetro de disco', '125 mm'],
      ['Velocidad en vacío', '11.000 rpm'],
      ['Peso', '1,9 kg'],
    ],
  }),
  product({
    slug: 'sierra-de-calar-650w',
    name: 'Sierra de calar 650 W',
    brand: 'T&T Básico',
    category: 'herramientas-electricas',
    priceCents: 3990,
    stock: 9,
    description:
      'Sierra de calar con movimiento pendular de cuatro niveles para cortes rectos y curvos en madera, plástico y metal fino. Base inclinable hasta 45°.',
    specs: [
      ['Potencia', '650 W'],
      ['Profundidad de corte en madera', '80 mm'],
      ['Inclinación de la base', '0–45°'],
      ['Incluye', '2 hojas de sierra'],
    ],
  }),
  product({
    slug: 'lijadora-orbital-240w',
    name: 'Lijadora orbital 240 W',
    brand: 'T&T Básico',
    category: 'herramientas-electricas',
    priceCents: 3495,
    stock: 3,
    description:
      'Lijadora de órbita para acabados finos en madera y para preparar superficies antes de pintar. Bolsa de recogida de polvo incluida.',
    specs: [
      ['Potencia', '240 W'],
      ['Base', '187 × 90 mm'],
      ['Órbitas por minuto', '22.000'],
      ['Recogida de polvo', 'Bolsa incluida'],
    ],
  }),

  // Herramientas manuales
  product({
    slug: 'destornilladores-precision-12',
    name: 'Juego de destornilladores de precisión (12 piezas)',
    brand: 'Ferrox',
    category: 'herramientas-manuales',
    priceCents: 1495,
    stock: 40,
    description:
      'Destornilladores de punta plana, de estrella y Torx para electrónica, gafas y pequeños aparatos. Puntas imantadas y estuche con cierre.',
    specs: [
      ['Piezas', '12'],
      ['Puntas', 'Plana, estrella y Torx'],
      ['Material', 'Acero al cromo-vanadio'],
    ],
  }),
  product({
    slug: 'martillo-carpintero-500g',
    name: 'Martillo de carpintero 500 g',
    brand: 'Ferrox',
    category: 'herramientas-manuales',
    priceCents: 1250,
    stock: 35,
    featured: true,
    description:
      'Martillo de uña con mango de fibra de vidrio que absorbe las vibraciones. Cabeza de acero forjado con uña para extraer clavos.',
    specs: [
      ['Peso de la cabeza', '500 g'],
      ['Mango', 'Fibra de vidrio con goma'],
      ['Longitud', '33 cm'],
    ],
  }),
  product({
    slug: 'llave-inglesa-250mm',
    name: 'Llave inglesa ajustable 250 mm',
    brand: 'Ferrox',
    category: 'herramientas-manuales',
    priceCents: 1190,
    stock: 28,
    description:
      'Llave ajustable con escala grabada en la mandíbula y tornillo sin fin de movimiento suave. Apertura máxima de 30 mm.',
    specs: [
      ['Longitud', '250 mm'],
      ['Apertura máxima', '30 mm'],
      ['Material', 'Acero al cromo-vanadio'],
    ],
  }),
  product({
    slug: 'llaves-combinadas-8-piezas',
    name: 'Juego de llaves combinadas 8–19 mm (8 piezas)',
    brand: 'Ferrox',
    category: 'herramientas-manuales',
    priceCents: 2495,
    stock: 20,
    description:
      'Llaves de boca y estrella en las medidas más usadas, con soporte de plástico para tenerlas ordenadas en el taller.',
    specs: [
      ['Medidas', '8, 10, 12, 13, 14, 16, 17 y 19 mm'],
      ['Acabado', 'Cromado satinado'],
      ['Incluye', 'Soporte de almacenaje'],
    ],
  }),
  product({
    slug: 'nivel-aluminio-60cm',
    name: 'Nivel de burbuja de aluminio 60 cm',
    brand: 'T&T Básico',
    category: 'herramientas-manuales',
    priceCents: 995,
    stock: 0,
    description:
      'Nivel de perfil de aluminio con tres burbujas (horizontal, vertical y 45°) y extremos de goma que protegen la pared.',
    specs: [
      ['Longitud', '60 cm'],
      ['Burbujas', '3'],
      ['Precisión', '0,5 mm/m'],
    ],
  }),

  // Tornillería y fijación
  product({
    slug: 'tornillos-madera-4x40-200',
    name: 'Tornillos para madera 4 × 40 mm (200 uds.)',
    brand: 'Anclafix',
    category: 'tornilleria-y-fijacion',
    priceCents: 695,
    stock: 120,
    description:
      'Tornillos de cabeza avellanada con punta autoperforante, para montar muebles y fijar madera sin agujero previo.',
    specs: [
      ['Medida', '4 × 40 mm'],
      ['Cabeza', 'Avellanada, estrella PZ2'],
      ['Acabado', 'Cincado'],
      ['Unidades', '200'],
    ],
  }),
  product({
    slug: 'tacos-nailon-8mm-100',
    name: 'Tacos de nailon 8 mm con tornillo (100 uds.)',
    brand: 'Anclafix',
    category: 'tornilleria-y-fijacion',
    priceCents: 749,
    stock: 90,
    description:
      'Tacos universales para ladrillo y hormigón con su tornillo. Para colgar estanterías, cuadros y soportes ligeros.',
    specs: [
      ['Diámetro del taco', '8 mm'],
      ['Tornillo', '5 × 50 mm'],
      ['Material', 'Nailon'],
      ['Unidades', '100'],
    ],
  }),
  product({
    slug: 'surtido-tornillos-tacos-400',
    name: 'Surtido de tornillos y tacos en maletín (400 piezas)',
    brand: 'Anclafix',
    category: 'tornilleria-y-fijacion',
    priceCents: 1890,
    stock: 25,
    featured: true,
    description:
      'Maletín con separadores y las medidas más habituales de tornillos, tacos y arandelas. Para tenerlo todo a mano en casa.',
    specs: [
      ['Piezas', '400'],
      ['Contenido', 'Tornillos, tacos y arandelas'],
      ['Maletín', 'Con 15 compartimentos'],
    ],
  }),
  product({
    slug: 'silicona-transparente-280ml',
    name: 'Silicona sellante transparente 280 ml',
    brand: 'Anclafix',
    category: 'tornilleria-y-fijacion',
    priceCents: 595,
    stock: 60,
    description:
      'Silicona neutra antimoho para sellar juntas de baño y cocina. Apta para cristal, cerámica y aluminio.',
    specs: [
      ['Contenido', '280 ml'],
      ['Color', 'Transparente'],
      ['Tipo', 'Neutra, antimoho'],
    ],
  }),

  // Pintura
  product({
    slug: 'pintura-plastica-blanca-15l',
    name: 'Pintura plástica blanca mate 15 L',
    brand: 'Cromalia',
    category: 'pintura',
    priceCents: 4990,
    stock: 22,
    featured: true,
    description:
      'Pintura para paredes y techos de interior, de alta cubrición y bajo olor. Rinde hasta 150 m² por capa.',
    specs: [
      ['Contenido', '15 L'],
      ['Acabado', 'Mate'],
      ['Rendimiento', 'Hasta 10 m²/L'],
      ['Uso', 'Interior'],
    ],
  }),
  product({
    slug: 'esmalte-satinado-verde-750ml',
    name: 'Esmalte acrílico satinado verde bosque 750 ml',
    brand: 'Cromalia',
    category: 'pintura',
    priceCents: 1495,
    stock: 30,
    description:
      'Esmalte al agua para madera y metal, interior y exterior. Secado rápido y sin olor a disolvente.',
    specs: [
      ['Contenido', '750 ml'],
      ['Acabado', 'Satinado'],
      ['Color', 'Verde bosque'],
      ['Secado al tacto', '1 hora'],
    ],
  }),
  product({
    slug: 'rodillo-antigoteo-22cm',
    name: 'Rodillo antigoteo 22 cm con mango',
    brand: 'Cromalia',
    category: 'pintura',
    priceCents: 895,
    stock: 45,
    description:
      'Rodillo de microfibra que retiene la pintura y evita salpicaduras. Mango con rosca para alargador.',
    specs: [
      ['Ancho', '22 cm'],
      ['Material', 'Microfibra de 12 mm'],
      ['Mango', 'Con rosca para alargador'],
    ],
  }),
  product({
    slug: 'cinta-carrocero-48mm',
    name: 'Cinta de carrocero 48 mm × 45 m',
    brand: 'T&T Básico',
    category: 'pintura',
    priceCents: 349,
    stock: 4,
    description:
      'Cinta de papel para proteger marcos, rodapiés y enchufes al pintar. Se retira sin dejar restos.',
    specs: [
      ['Ancho', '48 mm'],
      ['Longitud', '45 m'],
      ['Retirada', 'Hasta 7 días sin restos'],
    ],
  }),

  // Fontanería
  product({
    slug: 'grifo-monomando-lavabo',
    name: 'Grifo monomando de lavabo cromado',
    brand: 'Hidrel',
    category: 'fontaneria',
    priceCents: 3995,
    stock: 12,
    featured: true,
    description:
      'Grifo de lavabo con cartucho cerámico y aireador que reduce el consumo de agua. Latiguillos y fijación incluidos.',
    specs: [
      ['Acabado', 'Cromado'],
      ['Cartucho', 'Cerámico, 35 mm'],
      ['Caudal', '5 L/min'],
      ['Incluye', 'Latiguillos y fijación'],
    ],
  }),
  product({
    slug: 'cinta-teflon-12mm-5',
    name: 'Cinta de teflón 12 mm (pack de 5)',
    brand: 'Hidrel',
    category: 'fontaneria',
    priceCents: 395,
    stock: 80,
    description: 'Cinta de PTFE para sellar roscas de agua y evitar fugas en uniones de fontanería.',
    specs: [
      ['Ancho', '12 mm'],
      ['Longitud por rollo', '12 m'],
      ['Unidades', '5 rollos'],
    ],
  }),
  product({
    slug: 'llave-grifa-350mm',
    name: 'Llave de grifa 350 mm',
    brand: 'Ferrox',
    category: 'fontaneria',
    priceCents: 2190,
    stock: 14,
    description:
      'Llave de tubo para apretar y aflojar tuberías y racores. Mordazas templadas que agarran sin resbalar.',
    specs: [
      ['Longitud', '350 mm'],
      ['Apertura máxima', '50 mm'],
      ['Material', 'Acero forjado'],
    ],
  }),
  product({
    slug: 'desatascador-ventosa-fuelle',
    name: 'Desatascador de ventosa con fuelle',
    brand: 'Hidrel',
    category: 'fontaneria',
    priceCents: 1295,
    stock: 19,
    description:
      'Desatascador manual con fuelle que multiplica la presión. Para inodoros, fregaderos y duchas, sin productos químicos.',
    specs: [
      ['Longitud', '48 cm'],
      ['Material', 'Caucho y polipropileno'],
      ['Uso', 'Inodoro, fregadero y ducha'],
    ],
  }),

  // Electricidad
  product({
    slug: 'bombilla-led-e27-10w-3',
    name: 'Bombilla LED E27 10 W luz cálida (pack de 3)',
    brand: 'Lumicab',
    category: 'electricidad',
    priceCents: 795,
    stock: 70,
    description:
      'Bombillas LED de casquillo grueso, equivalentes a 75 W. Luz cálida para salón y dormitorio.',
    specs: [
      ['Casquillo', 'E27'],
      ['Potencia', '10 W (equivale a 75 W)'],
      ['Luz', 'Cálida, 2.700 K'],
      ['Unidades', '3'],
    ],
  }),
  product({
    slug: 'regleta-5-enchufes',
    name: 'Regleta de 5 enchufes con interruptor 1,5 m',
    brand: 'Lumicab',
    category: 'electricidad',
    priceCents: 1290,
    stock: 33,
    description:
      'Regleta con toma de tierra, interruptor luminoso y protección infantil en los enchufes.',
    specs: [
      ['Enchufes', '5, con toma de tierra'],
      ['Cable', '1,5 m'],
      ['Potencia máxima', '3.500 W'],
    ],
  }),
  product({
    slug: 'detector-tension-sin-contacto',
    name: 'Detector de tensión sin contacto',
    brand: 'Lumicab',
    category: 'electricidad',
    priceCents: 1695,
    stock: 11,
    featured: true,
    description:
      'Comprueba si un cable o enchufe tiene corriente sin tocarlo, con aviso de luz y sonido. Imprescindible antes de cambiar un enchufe.',
    specs: [
      ['Rango', '12–1.000 V CA'],
      ['Aviso', 'Luz y sonido'],
      ['Pilas', '2 × AAA incluidas'],
    ],
  }),
  product({
    slug: 'cable-flexible-2-5mm-25m',
    name: 'Cable eléctrico flexible 2,5 mm² (rollo de 25 m)',
    brand: 'Lumicab',
    category: 'electricidad',
    priceCents: 2990,
    stock: 8,
    description:
      'Cable unipolar de cobre para instalaciones de enchufes y electrodomésticos. Color marrón (fase).',
    specs: [
      ['Sección', '2,5 mm²'],
      ['Longitud', '25 m'],
      ['Color', 'Marrón'],
      ['Tensión', '450/750 V'],
    ],
  }),

  // Jardín
  product({
    slug: 'tijera-podar-bypass',
    name: 'Tijera de podar de bypass',
    brand: 'Verdial',
    category: 'jardin',
    priceCents: 1795,
    stock: 26,
    description:
      'Tijera de corte limpio para ramas verdes de hasta 20 mm. Hojas de acero con recubrimiento antiadherente y cierre de seguridad.',
    specs: [
      ['Corte máximo', '20 mm'],
      ['Hojas', 'Acero con recubrimiento'],
      ['Longitud', '21 cm'],
    ],
  }),
  product({
    slug: 'manguera-extensible-15m',
    name: 'Manguera extensible 15 m con pistola',
    brand: 'Verdial',
    category: 'jardin',
    priceCents: 2490,
    stock: 16,
    featured: true,
    description:
      'Manguera que se estira con la presión del agua y vuelve a su tamaño al cerrar. Pistola de 7 posiciones incluida.',
    specs: [
      ['Longitud extendida', '15 m'],
      ['Pistola', '7 posiciones'],
      ['Conexión', '1/2" y 3/4"'],
    ],
  }),
  product({
    slug: 'cortacesped-electrico-1400w',
    name: 'Cortacésped eléctrico 1.400 W 34 cm',
    brand: 'Verdial',
    category: 'jardin',
    priceCents: 12900,
    stock: 6,
    description:
      'Cortacésped para jardines de hasta 300 m², con cinco alturas de corte y bolsa de recogida de 35 L.',
    specs: [
      ['Potencia', '1.400 W'],
      ['Ancho de corte', '34 cm'],
      ['Alturas de corte', '5, de 20 a 70 mm'],
      ['Bolsa', '35 L'],
    ],
  }),
  product({
    slug: 'guantes-jardineria-m',
    name: 'Guantes de jardinería talla M',
    brand: 'T&T Básico',
    category: 'jardin',
    priceCents: 495,
    stock: 50,
    description:
      'Guantes de punto con palma de látex que protegen de cortes y rozaduras sin perder tacto.',
    specs: [
      ['Talla', 'M'],
      ['Palma', 'Látex rugoso'],
      ['Puño', 'Elástico'],
    ],
  }),
]

/** Por debajo de esta cantidad se muestra «Quedan pocas unidades». */
export const LOW_STOCK = 5
