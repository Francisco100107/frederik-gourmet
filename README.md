# Frederik Gourmet — sitio web

**🔗 Ver online: https://frederik-gourmet.vercel.app**

![Frederik Gourmet](assets/img/og-frederik.jpg)

Sitio de una página para Frederik Gourmet, que hace tartas saladas gourmet en Montevideo. Muestra las tartas grandes e individuales, las tres masas, el menú de sabores, las New York Cookies y los boxes de temporada. Cada pedido termina en WhatsApp con un mensaje ya armado según el tamaño, el sabor, la masa, la cantidad y la fecha, que se puede editar antes de enviarlo. No hay carrito ni pagos.

**Hecho con:** HTML, CSS y JavaScript sin frameworks · un script de build en Node que escribe el catálogo dentro del HTML, así la página funciona completa sin JavaScript · catálogo, precios, promociones y contacto en un solo archivo de datos · promos que se ocultan solas al vencer · imágenes en WebP con varios tamaños · Open Graph · publicado en Vercel.

---

## Verlo en tu computadora

Después de cambiar `catalogo.js`, regenerá el HTML (hace falta Node.js 20 o más nuevo):

```powershell
node scripts/build.mjs
```

y en esta carpeta:

```powershell
python -m http.server 8737
```

Abrí <http://localhost:8737>.

## Cómo funciona el build

`scripts/build.mjs` lee `assets/js/catalogo.js` y escribe en `index.html`, entre los marcadores `<!-- build:… -->` y `<!-- /build:… -->`, las fichas, el menú de sabores con precios, los dulces, los boxes, las entregas, las preguntas frecuentes y las reseñas. También completa los enlaces de WhatsApp, los datos de contacto y las etiquetas `canonical`, `og:url` y `og:image`. Después copia el sitio a `dist/`.

- Cada «Encargar» es un enlace directo a WhatsApp con el mensaje armado, así que funciona sin JavaScript.
- `assets/js/app.js` solo agrega el diálogo de pedido, la validación de fechas, el menú móvil y el ocultado de promos vencidas. No vuelve a armar el contenido.
- `assets/js/pedido.js` tiene la lógica de precios y mensajes, compartida entre el build y el navegador.
- El build se puede correr varias veces: reemplaza lo de adentro de los marcadores y deja el resto igual. Si falta una foto, se detiene con un error.

## Publicación

Publicado en Vercel (proyecto `frederik-gourmet`, cuenta frvillar9-7258): **https://frederik-gourmet.vercel.app**

Vercel corre `node scripts/build.mjs` en cada deploy y publica la carpeta `dist/` (ver `vercel.json`). `.vercelignore` deja afuera las notas internas y `fotos-para-editar/`. Para publicar, desde esta carpeta:

```powershell
npx vercel@latest deploy --prod --yes --scope frvillar9-7258
```

Si cambia la dirección del sitio, cambiá `sitio.url` en `catalogo.js`: de ahí salen `canonical`, `og:url` y `og:image`.

## Dónde se edita cada cosa

Todo el contenido comercial está en **`assets/js/catalogo.js`**:

| Qué | Dónde |
|---|---|
| WhatsApp, Instagram, mensaje general | `contacto` |
| Dirección del sitio e imagen para compartir | `sitio` |
| Anticipación, días de entrega, zonas, costo de envío por zona, medios de pago, zona de retiro, horarios | `condiciones` (lo vacío se muestra como «Consultanos» o no se muestra) |
| Sabores de tartas, en qué tamaños vienen y sus precios | `sabores` (`tamanos` y `precios`) |
| Masas y qué sabores van en cada una | `masas` y `gruposDeMasa` |
| Fichas del catálogo: nombre, medida, descripción, precio, foto | `productos` |
| Cantidades de las individuales (cajas de 3, 6 o 9) y su precio | `productos` → `tarta-individual` → `cantidades` |
| Promos con fecha, como los boxes navideños | `promociones`: se ocultan solas al pasar `hasta`. `cierre` es el último día para encargar y `entrega` fija el día de entrega |
| Porciones de la tarta grande, precio de las cookies | `productos` (`porciones`, `precio`) |
| Precio de la masa de mix de semillas | `precioMixSemillas` |
| Etiqueta «Vegetariana» y foto chica de cada sabor | `sabores` (`vegetariana`, `foto`) |
| Reseñas, prensa y preguntas frecuentes | `resenas`, `prensa`, `preguntas` (vacías no aparecen) |

- **Precios:** en las tartas, cada sabor tiene `precios: { grande: 1490, individual: 380 }`. El de las individuales es por unidad, y el sitio calcula la caja de 3. La ficha muestra «Desde» el más bajo. En los demás productos, cambiá `precio: null` por el número, por ejemplo `precio: 960`.
- **Fotos:** van en `assets/img/` como `nombre-480.webp`, `nombre-800.webp` y `nombre-1000.webp`, verticales 4:5 para tartas y dulces. En el producto, poné `foto.archivo: 'nombre'`. Los boxes usan fotos 3:2 de la caja abierta (`formato: '3x2'`). La foto opcional de cada sabor va como `sabor-nombre-160.webp`, cuadrada de 160 × 160.
- **Si cambia el WhatsApp:** cambialo en `contacto` y corré el build, que actualiza todos los enlaces. Con `verificado: false`, todos los botones pasan a Instagram.

Después de cambiar CSS o JS, subí el número `?v=` en `index.html` para que los navegadores no usen la versión vieja guardada.

## Archivos

- `index.html`: estructura y textos fijos, más el contenido que escribe el build.
- `scripts/build.mjs`: genera el contenido desde el catálogo y arma `dist/`.
- `assets/css/styles.css`: estilos, con la paleta y la tipografía al principio.
- `assets/js/pedido.js`: precios, fechas y mensajes de WhatsApp.
- `assets/js/app.js`: diálogo de pedido, validación de fechas, menú móvil y promos vencidas.
- `REFERENCIAS.md`: de dónde sale cada dato y cada foto, y qué falta.

Las tipografías Fraunces y DM Sans se cargan desde Google Fonts.
