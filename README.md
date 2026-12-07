# Frederik Gourmet — sitio web

**🔗 Ver online: https://frederik-gourmet.vercel.app**

![Frederik Gourmet](assets/img/og-frederik.jpg)

Sitio de una página para Frederik Gourmet, que hace tartas saladas gourmet en Montevideo. Muestra las tartas grandes e individuales, las tres masas, el menú de sabores, las New York Cookies y los boxes de temporada. Cada pedido termina en WhatsApp con un mensaje ya armado según el tamaño, el sabor, la masa, la cantidad y la fecha, que se puede editar antes de enviarlo. No hay carrito ni pagos.

**Hecho con:** HTML, CSS y JavaScript sin frameworks ni build · catálogo, precios, promociones y contacto en un solo archivo de datos · promos que se ocultan solas al vencer · imágenes en WebP con varios tamaños · Open Graph · publicado en Vercel.

---

## Verlo en tu computadora

En esta carpeta:

```powershell
python -m http.server 8737
```

y abrí <http://localhost:8737>. También podés abrir `index.html` con doble clic.

## Publicación

Publicado en Vercel (proyecto `frederik-gourmet`, cuenta frvillar9-7258): **https://frederik-gourmet.vercel.app**

Se sube la carpeta `_deploy`, que es una copia limpia con `index.html`, `robots.txt`, `vercel.json` y `assets/`. No incluye las notas internas ni `fotos-para-editar/`. Para volver a publicar después de un cambio, copiá esos archivos a `_deploy` y, desde esa carpeta y con Node.js instalado:

```powershell
npx vercel@latest deploy --prod --yes --scope frvillar9-7258
```

Si cambia la dirección del sitio, actualizá `og:url`, `og:image` y `canonical` en `index.html`.

## Dónde se edita cada cosa

Todo el contenido comercial está en **`assets/js/catalogo.js`**:

| Qué | Dónde |
|---|---|
| WhatsApp, Instagram, mensaje general | `contacto` |
| Anticipación, zonas, días, retiro, costo de envío, medios de pago, horarios | `condiciones` (lo que esté en `null` se muestra como «Consultanos») |
| Sabores de tartas, en qué tamaños vienen y sus precios | `sabores` (`tamanos` y `precios`) |
| Masas y qué sabores van en cada una | `masas` y `gruposDeMasa` |
| Fichas del catálogo: nombre, medida, descripción, precio, foto | `productos` |
| Cantidades de las individuales (cajas de 3, 6 o 9) y su precio | `productos` → `tarta-individual` → `cantidades` |
| Promos con fecha, como los boxes navideños | `promociones` (se ocultan solas cuando pasa la fecha `hasta`) |

- **Precios:** en las tartas, cada sabor tiene `precios: { grande: 1490, individual: 380 }`. El de las individuales es por unidad. La ficha muestra «Desde» el más bajo. En los demás productos, cambiá `precio: null` por el número, por ejemplo `precio: 960`.
- **Fotos:** van en `assets/img/` como `nombre-480.webp`, `nombre-800.webp` y `nombre-1000.webp`, verticales 4:5 para tartas y dulces. En el producto, poné `foto.archivo: 'nombre'`. Los boxes usan fotos 3:2 de la caja abierta (`formato: '3x2'`).
- **Si cambia el WhatsApp:** actualizá también los `href` de respaldo en `index.html`. Con `verificado: false`, todos los botones pasan a Instagram.

Después de cambiar CSS o JS, subí el número `?v=` en `index.html` para que los navegadores no usen la versión vieja guardada.

## Archivos

- `index.html`: estructura y textos fijos.
- `assets/css/styles.css`: estilos, con la paleta y la tipografía al principio.
- `assets/js/app.js`: arma el catálogo, el menú de sabores, el diálogo de pedido y el enlace de WhatsApp.
- `REFERENCIAS.md`: de dónde sale cada dato y cada foto, y qué falta.

Las tipografías Fraunces y DM Sans se cargan desde Google Fonts.
