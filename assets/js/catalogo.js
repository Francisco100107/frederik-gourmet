/*
 * Frederik Gourmet — datos centralizados del sitio.
 *
 * Este es el ÚNICO archivo que hay que tocar para actualizar productos,
 * sabores, masas, cantidades, precios, promociones, condiciones de entrega
 * y contacto. Las fuentes de cada dato están en REFERENCIAS.md.
 *
 * Reglas:
 *  - precio: número en pesos uruguayos (ej. 1450) o null si no está publicado.
 *    Con null, la ficha muestra «Consultá el precio».
 *    Tartas: el precio va en cada sabor, en «precios» (grande e individual).
 *    El de las individuales es por unidad. La ficha muestra «Desde» el más bajo.
 *    Si una cantidad tiene precio propio, ponelo en esa opción.
 *  - foto: null muestra una ficha tipográfica. Cada foto debe ser del producto.
 *    Tartas y dulces: verticales 4:5. Boxes: 3:2 (formato: '3x2'), con la caja abierta.
 *  - promo: id de una promoción. El producto se oculta cuando la promo vence.
 *  - Un dato de condiciones en null se muestra como «Consultanos».
 *  - Para sacar un sabor del menú, borralo de «sabores». Para que un sabor
 *    también se venda individual, agregá 'individual' en «tamanos».
 */
window.FREDERIK = {
  marca: {
    nombre: 'Frederik Gourmet',
    ubicacion: 'Montevideo, Uruguay'
  },

  contacto: {
    whatsapp: {
      numero: '59899230778',          // formato internacional, sin + ni espacios
      visible: '099 230 778',
      verificado: true                // false = todos los botones van a Instagram
    },
    instagram: {
      usuario: 'frederikgourmet',
      url: 'https://www.instagram.com/frederikgourmet/'
    },
    mensajeGeneral: 'Hola, quisiera hacer un pedido.'
  },

  condiciones: {
    anticipacionHoras: 48,
    zonasEnvio: ['Montevideo', 'Ciudad de la Costa'],
    dias: 'de lunes a sábado',
    retiro: true,
    puntoRetiro: null,   // PENDIENTE: no publicado
    costoEnvio: null,    // PENDIENTE: no publicado
    mediosPago: null,    // PENDIENTE: no publicado
    horarios: null       // PENDIENTE: no publicado
  },

  promociones: [
    {
      id: 'navidad-2026',
      etiqueta: 'Navidad 2026',
      titulo: 'Boxes navideños para regalar y compartir',
      bajada: 'El menú de las Fiestas suma dos boxes dulces a nuestras tartas saladas grandes e individuales.',
      desde: '2026-11-30T00:00:00-03:00',
      hasta: '2026-12-17T23:59:59-03:00',
      fechaEntrega: '24/12',
      condiciones: [
        'Agendamos pedidos hasta el 17/12 inclusive',
        'Entregas para el 24/12',
        'Cupos limitados'
      ]
    }
  ],

  categorias: [
    {
      id: 'tartas',
      titulo: 'Tartas saladas gourmet',
      bajada: 'Hechas en el día, sin conservantes y con productos de primera calidad. Elegí el tamaño, el sabor y la masa.'
    },
    {
      id: 'dulces',
      titulo: 'Algo dulce',
      bajada: ''
    },
    {
      id: 'boxes',
      titulo: 'Boxes navideños',
      bajada: ''
    }
  ],

  /* ---------- Tartas: masas y sabores ---------- */
  masas: {
    '0000':     { nombre: 'Harina 0000',     enMensaje: 'en masa de harina 0000' },
    'semillas': { nombre: 'Mix de semillas', enMensaje: 'en masa de mix de semillas' },
    'integral': { nombre: 'Integral',        enMensaje: 'en masa integral' }
  },

  // Cada sabor pertenece a un grupo, que define en qué masas se hace.
  gruposDeMasa: [
    { id: 'clasica',  titulo: 'En masa de harina 0000 o mix de semillas', masas: ['0000', 'semillas'] },
    { id: 'integral', titulo: 'En masa integral',                          masas: ['integral'] }
  ],

  // tamanos: 'grande' (28 cm) y/o 'individual' (12 cm).
  // precios: en pesos, por tamaño; el de individual es por unidad. null = «Consultá el precio».
  // sin: variante opcional del sabor (la persona la marca al encargar).
  sabores: [
    { id: 'azul-lomito-peras', grupo: 'clasica', tamanos: ['grande'],
      precios: { grande: 1490 },
      nombre: 'Queso azul, lomito y peras',
      sin: { etiqueta: 'Sin queso azul', enMensaje: 'lomito y peras, sin queso azul' } },
    { id: 'brie-cebollas', grupo: 'clasica', tamanos: ['grande', 'individual'],
      precios: { grande: 1490, individual: 380 },
      nombre: 'Queso brie y cebollas caramelizadas' },
    { id: 'cabra-rucula', grupo: 'clasica', tamanos: ['grande'],
      precios: { grande: null },   // PENDIENTE: no figura en la lista de precios del 7/12/2026
      nombre: 'Queso de cabra, rúcula y tomates secos',
      sin: { etiqueta: 'Sin queso de cabra', enMensaje: 'rúcula y tomates secos, sin queso de cabra' } },
    { id: 'azul-brocoli', grupo: 'clasica', tamanos: ['grande'],
      precios: { grande: 1490 },
      nombre: 'Queso azul, brócoli y almendras tostadas' },
    { id: 'quiche-panceta', grupo: 'clasica', tamanos: ['grande', 'individual'],
      precios: { grande: 1350, individual: 350 },
      nombre: 'Quiche de panceta y queso' },
    { id: 'quiche-cebolla', grupo: 'clasica', tamanos: ['grande', 'individual'],
      precios: { grande: 1350, individual: 350 },
      nombre: 'Quiche de cebolla y champiñones' },
    { id: 'quiche-jamon', grupo: 'clasica', tamanos: ['grande', 'individual'],
      precios: { grande: 1290, individual: 350 },
      nombre: 'Quiche de jamón y queso' },
    { id: 'caprese', grupo: 'clasica', tamanos: ['grande', 'individual'],
      precios: { grande: 1290, individual: 350 },
      nombre: 'Caprese' },

    { id: 'puerros-panceta', grupo: 'integral', tamanos: ['grande'],
      precios: { grande: 1390 },
      nombre: 'Puerros grillados con panceta',
      sin: { etiqueta: 'Sin panceta', enMensaje: 'puerros grillados, sin panceta' } },
    { id: 'ricotta-espinaca', grupo: 'integral', tamanos: ['grande', 'individual'],
      precios: { grande: 1290, individual: 350 },
      nombre: 'Ricotta y espinaca' },
    { id: 'calabaza', grupo: 'integral', tamanos: ['grande', 'individual'],
      precios: { grande: 1290, individual: 350 },
      nombre: 'Calabaza grillada' },
    { id: 'parmigiana', grupo: 'integral', tamanos: ['grande'],
      precios: { grande: 1390 },
      nombre: 'Parmigiana de berenjenas' },
    { id: 'verduras-salteadas', grupo: 'integral', tamanos: ['grande'],
      precios: { grande: null },   // PENDIENTE: no figura en la lista de precios del 7/12/2026
      nombre: 'Verduras salteadas con muzzarella',
      detalle: 'Cebolla, morrón, zanahoria y puerro' }
  ],

  /* ---------- Productos (fichas del catálogo) ---------- */
  productos: [
    {
      id: 'tarta-grande',
      categoria: 'tartas',
      tarta: 'grande',                 // usa los sabores con tamanos 'grande'
      nombre: 'Tarta grande',
      nombreCorto: 'Grande · 28 cm',
      enMensaje: 'una tarta grande (28 cm)',
      medida: '28 cm de diámetro',
      descripcion: 'Alta y de masa crocante, para la mesa familiar o una reunión. Se puede porcionar y congelar.',
      precio: null,
      cantidades: null,
      foto: {
        archivo: 'tartas-grandes-mesa',
        anchos: [480, 800, 1000],
        alt: 'Tartas saladas grandes de Frederik Gourmet sobre una mesa de madera, de borde alto. Adelante, una de queso azul, brócoli y almendras tostadas; alrededor, una caprese y una de espinaca en masa integral.'
      }
    },
    {
      id: 'tarta-individual',
      categoria: 'tartas',
      tarta: 'individual',
      nombre: 'Tartas individuales',
      nombreCorto: 'Individuales · 12 cm',
      enMensaje: 'tartas individuales (12 cm)',
      medida: '12 cm de diámetro',
      descripcion: 'Se venden de a 3 del mismo sabor, en cajas de 3, 6 o 9 unidades.',
      precio: null,
      porUnidad: true,                 // el precio de cada sabor es por unidad
      cantidades: {
        nombre: 'Cantidad',
        ayuda: 'Van de a 3 del mismo sabor. Si querés combinar sabores, contanos en el mensaje.',
        opciones: [
          { id: '3', nombre: '3 unidades', enMensaje: '3 tartas individuales (12 cm)', precio: null },
          { id: '6', nombre: '6 unidades', enMensaje: '6 tartas individuales (12 cm)', precio: null },
          { id: '9', nombre: '9 unidades', enMensaje: '9 tartas individuales (12 cm)', precio: null }
        ]
      },
      foto: {
        archivo: 'tartas-individuales-papel',
        anchos: [480, 800, 1000],
        alt: 'Seis tartas individuales de Frederik Gourmet sobre papel manteca: caprese, de cebollas caramelizadas y dos en masa integral.'
      }
    },
    {
      id: 'new-york-cookies',
      categoria: 'dulces',
      nombre: 'New York Cookies',
      enMensaje: 'New York Cookies',
      medida: null,
      descripcion: 'Crocantes por fuera y húmedas por dentro, con chocolate belga y nueces.',
      precio: null,
      cantidades: null,
      pregunta: '¿Me pasan el precio y las cantidades disponibles?',
      foto: {
        archivo: 'new-york-cookies-plato',
        anchos: [480, 800, 1000],
        alt: 'New York Cookies de Frederik Gourmet sobre un plato celeste: grandes, doradas y con trozos de chocolate.'
      }
    },
    {
      id: 'box-galletas-alfajores',
      categoria: 'boxes',
      promo: 'navidad-2026',
      nombre: 'Box Galletas y Alfajores',
      enMensaje: 'el Box Galletas y Alfajores (25 unidades)',
      medida: '25 unidades',
      descripcion: 'Surtido artesanal de galletas y alfajores decorados para las Fiestas.',
      precio: 980,
      cantidades: null,
      foto: {
        archivo: 'box-galletas-alfajores-3x2',
        anchos: [640, 1000, 1400],
        formato: '3x2',
        alt: 'Box Galletas y Alfajores abierto: galletas con baño de chocolate, pistachos y granas navideñas, junto a la caja roja con moño.'
      }
    },
    {
      id: 'box-cookies-navidenas',
      categoria: 'boxes',
      promo: 'navidad-2026',
      nombre: 'Box Cookies Navideñas',
      enMensaje: 'el Box Cookies Navideñas (8 unidades)',
      medida: '8 unidades',
      descripcion: 'New York Cookies XL en edición especial de Fiestas.',
      precio: 960,
      cantidades: null,
      foto: {
        archivo: 'box-cookies-navidenas-3x2',
        anchos: [640, 1000, 1400],
        formato: '3x2',
        alt: 'Caja con ocho cookies XL decoradas con confites rojos y verdes y hilos de chocolate blanco.'
      }
    }
  ]
};
