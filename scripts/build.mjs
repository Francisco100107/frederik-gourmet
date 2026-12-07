// Frederik Gourmet — build.
// Lee assets/js/catalogo.js y escribe dentro de index.html el menú, los precios, las fichas,
// los boxes, las entregas, las preguntas y las reseñas, para que la página se vea completa
// aunque el navegador no ejecute JavaScript. app.js después solo agrega el diálogo de pedido
// y oculta las promos vencidas.
//
// Uso: node scripts/build.mjs
//  - Actualiza index.html en su lugar (entre los comentarios <!-- build:… --> y <!-- /build:… -->),
//    así el archivo del repo siempre está completo y se puede abrir sin build.
//  - Copia lo publicable a dist/ (lo que sirve Vercel).
// Es idempotente: correrlo dos veces da el mismo resultado.

import { readFileSync, writeFileSync, existsSync, rmSync, mkdirSync, cpSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const ruta = (...p) => join(RAIZ, ...p);

/* ---------- Datos y reglas (los mismos archivos que usa el navegador) ---------- */
const ctx = { window: {} };
ctx.globalThis = ctx.window;
vm.createContext(ctx);
vm.runInContext(readFileSync(ruta('assets/js/catalogo.js'), 'utf8'), ctx, { filename: 'catalogo.js' });
vm.runInContext(readFileSync(ruta('assets/js/pedido.js'), 'utf8'), ctx, { filename: 'pedido.js' });
const D = ctx.window.FREDERIK;
const ahora = new Date();
const P = ctx.window.FrederikPedido(D, ahora);
const C = D.condiciones;

/* ---------- Utilidades ---------- */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const vacio = (v) => v == null || v === '' || (Array.isArray(v) && !v.length);
const sangrar = (txt, n) => txt.split('\n').map((l) => (l ? ' '.repeat(n) + l : l)).join('\n');
const aviso = [];

function region(html, nombre, contenido) {
  const a = `<!-- build:${nombre} -->`;
  const b = `<!-- /build:${nombre} -->`;
  const i = html.indexOf(a);
  const j = html.indexOf(b);
  if (i < 0 || j < i) throw new Error(`Falta la región ${nombre} en index.html`);
  const inicioLinea = html.lastIndexOf('\n', i) + 1;
  const n = i - inicioLinea;
  const cuerpo = contenido ? '\n' + sangrar(contenido.trim(), n) + '\n' + ' '.repeat(n) : '\n' + ' '.repeat(n);
  return html.slice(0, i + a.length) + cuerpo + html.slice(j);
}

const ICONO_CHAT = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-chat"/></svg>';
const linkExterno = (href) => `href="${esc(href)}" target="_blank" rel="noopener"`;
const consultar = () => P.waOK
  ? `<a class="tap" ${linkExterno(P.linkPedido('Hola, quisiera hacer una consulta.'))}>Consultanos por WhatsApp</a>`
  : `<a class="tap" ${linkExterno(D.contacto.instagram.url)}>Consultanos por Instagram</a>`;

/* ---------- Fichas de producto ---------- */
function imagen(f) {
  const apaisada = f.formato === '3x2';
  const src = (w) => `assets/img/${f.archivo}-${w}.webp`;
  const srcset = f.anchos.map((w) => `${src(w)} ${w}w`).join(', ');
  const sizes = apaisada ? '(min-width: 900px) 600px, 100vw' : '(min-width: 1160px) 540px, (min-width: 680px) 46vw, 100vw';
  const [w, h] = apaisada ? [1000, 667] : [800, 1000];
  return `<img src="${src(f.anchos[0])}" srcset="${srcset}" sizes="${sizes}" width="${w}" height="${h}" loading="lazy" decoding="async" alt="${esc(f.alt)}">`;
}

function ficha(prod) {
  const promo = P.promoDe(prod);
  const atrPromo = prod.promo ? ` data-promo="${esc(prod.promo)}"` : '';
  const media = prod.foto
    ? `<div class="producto__media">${imagen(prod.foto)}</div>`
    : `<div class="producto__media"><div class="producto__tipo" aria-hidden="true"><span class="producto__tipo-nombre">${esc(prod.nombre)}</span><img src="assets/img/logo-crema.webp" alt="" width="180" height="78" loading="lazy"></div></div>`;

  const info = [`<h3 class="producto__nombre">${esc(prod.nombre)}</h3>`];
  if (prod.medida) {
    const porciones = prod.porciones ? `, rinde ${esc(prod.porciones)} porciones` : '';
    info.push(`<p class="producto__medida">${esc(prod.medida)}${porciones}</p>`);
  }
  if (prod.descripcion) info.push(`<p class="producto__desc">${esc(prod.descripcion)}</p>`);
  if (prod.tarta) {
    const lista = P.saboresDe(prod);
    const masas = [...new Set(lista.flatMap((s) => P.masasDeSabor(s)))].map((m) => P.minus(D.masas[m].nombre));
    info.push(`<p class="producto__sabores"><a class="tap" href="#sabores">${lista.length} sabores</a> en masa de ${esc(P.listaHumana(masas, 'o'))}</p>`);
  }

  const pr = P.precioDesde(prod);
  const desde = prod.tarta || prod.cantidades ? 'Desde ' : '';
  let precio = pr != null
    ? `<p class="precio">${desde}${P.textoPrecio(pr, prod)}</p>`
    : '<p class="precio precio--consultar">Consultá el precio</p>';
  const caja = P.textoCaja(pr, prod);
  if (caja) precio += `<p class="precio__caja">${esc(desde ? caja.replace(': ', ': desde ') : caja)}</p>`;

  const etiqueta = P.waOK ? 'Encargar' : 'Consultar';
  const cerrada = promo && promo.cerrada;
  const boton = cerrada
    ? '<p class="producto__cerrado">Sin cupo: ya cerramos los pedidos.</p>'
    : `<a class="btn btn--primary" ${linkExterno(P.linkPedido(P.armarMensaje(prod, null, '')))} data-encargar="${esc(prod.id)}" aria-label="${etiqueta} ${esc(prod.nombre)}">${etiqueta}</a>`;
  info.push(`<div class="producto__pie">\n  <div class="producto__precios">${precio}</div>\n  ${boton}\n</div>`);

  return `<article class="producto" id="producto-${esc(prod.id)}"${atrPromo}>
  ${media}
  <div class="producto__info">
${sangrar(info.join('\n'), 4)}
  </div>
</article>`;
}

const productosDe = (cat) => D.productos.filter((p) => p.categoria === cat && (!p.promo || (P.promos[p.promo] && P.promos[p.promo].noVencida)));
const categoria = (id) => (D.categorias || []).find((c) => c.id === id) || { titulo: '', bajada: '' };

/* ---------- Secciones ---------- */
function seccionTartas() {
  const cat = categoria('tartas');
  const lista = productosDe('tartas');
  return `<header class="section__head">
  <h2 id="tartas-titulo">${esc(cat.titulo)}</h2>
${cat.bajada ? `  <p class="section__lead">${esc(cat.bajada)}</p>\n` : ''}</header>
<div class="productos productos--tartas">
${sangrar(lista.map(ficha).join('\n'), 2)}
</div>`;
}

function notaMixSemillas() {
  const n = D.precioMixSemillas || {};
  if (n.mismoPrecio === true) return 'Mismo precio en masa de harina 0000 o mix de semillas.';
  if (n.mismoPrecio === false && n.recargo != null) return `La masa de mix de semillas suma ${P.formatoPrecio(n.recargo)}.`;
  return '';
}

function seccionSabores() {
  const grande = P.tartaPorTamano.grande;
  const ind = P.tartaPorTamano.individual;
  if (!grande || !(D.sabores || []).length) return '';
  const etiqueta = P.waOK ? 'Encargar' : 'Consultar';
  const grupos = (D.gruposDeMasa || []).map((g) => {
    const delGrupo = D.sabores.filter((s) => s.grupo === g.id);
    if (!delGrupo.length) return '';
    const nota = g.masas.includes('semillas') ? notaMixSemillas() : '';
    const items = delGrupo.map((s) => {
      const partes = [];
      if (s.foto && s.foto.archivo) {
        partes.push(`<img class="sabor__foto" src="assets/img/${esc(s.foto.archivo)}-160.webp" width="64" height="64" loading="lazy" decoding="async" alt="${esc(s.foto.alt || s.nombre)}">`);
      }
      const txt = [`<span class="sabor__nombre">${esc(s.nombre)}</span>`];
      const notas = [];
      if (s.detalle) notas.push(s.detalle);
      if (s.sin) notas.push('También ' + P.minus(s.sin.etiqueta));
      if (notas.length) txt.push(`<span class="sabor__nota">${esc(notas.join('. '))}</span>`);
      if (s.tamanos.includes('individual') && ind) {
        const pi = P.precioSabor(s, ind);
        txt.push(`<span class="sabor__ind">Individual${pi != null ? ' ' + P.textoPrecio(pi, ind) : ''}</span>`);
        const caja = P.textoCaja(pi, ind);
        if (caja) txt.push(`<span class="sabor__caja">${esc(caja)}</span>`);
      }
      if (s.vegetariana === true) txt.push('<span class="sabor__ind sabor__veg">Vegetariana</span>');
      partes.push(`<div class="sabor__txt">\n  ${txt.join('\n  ')}\n</div>`);
      const prod = s.tamanos.includes('grande') ? grande : P.tartaPorTamano[s.tamanos[0]];
      const pg = P.precioSabor(s, prod);
      partes.push(pg != null
        ? `<span class="sabor__precio">${P.formatoPrecio(pg)}</span>`
        : '<span class="sabor__precio sabor__precio--consultar">A consultar</span>');
      const href = P.linkPedido(P.armarMensaje(prod, { sabor: s, masa: P.masasDeSabor(s)[0] }, ''));
      partes.push(`<a class="sabor__btn" ${linkExterno(href)} data-encargar="${esc(prod.id)}" data-sabor="${esc(s.id)}">${etiqueta}<span class="sr-only"> ${esc(s.nombre)}</span></a>`);
      return `<li class="sabor">\n${sangrar(partes.join('\n'), 2)}\n</li>`;
    });
    return `<section class="carta__grupo" aria-labelledby="grupo-${esc(g.id)}">
  <h3 id="grupo-${esc(g.id)}">${esc(g.titulo)}</h3>
${nota ? `  <p class="carta__nota">${esc(nota)}</p>\n` : ''}  <ul class="carta__lista">
${sangrar(items.join('\n'), 4)}
  </ul>
</section>`;
  }).filter(Boolean);

  const textoInd = ind
    ? ` Los que tienen la marca <span class="sabor__ind">Individual</span> también vienen en 12&nbsp;cm, con su precio por unidad${ind.cajaDe ? ` y el de la caja de ${ind.cajaDe}` : ''}.`
    : '';
  return `<section class="carta catalog" id="sabores" aria-labelledby="sabores-titulo">
  <div class="wrap">
    <header class="carta__head">
      <h2 id="sabores-titulo">Menú de sabores</h2>
      <p>Todos se hacen en tamaño grande, de 28&nbsp;cm.${textoInd} Precios en pesos uruguayos.</p>
    </header>
    <div class="carta__cols">
${sangrar(grupos.join('\n'), 6)}
    </div>
  </div>
</section>`;
}

function seccionDulces() {
  const lista = productosDe('dulces');
  if (!lista.length) return '';
  const cat = categoria('dulces');
  return `<section class="section catalog dulces" id="dulces" aria-labelledby="dulces-titulo">
  <div class="wrap">
    <h2 class="sr-only" id="dulces-titulo">${esc(cat.titulo)}</h2>
    <div class="productos productos--dulces">
${sangrar(lista.map(ficha).join('\n'), 6)}
    </div>
  </div>
</section>`;
}

function seccionPromo() {
  const p = (D.promociones || []).find((x) => P.promos[x.id] && P.promos[x.id].noVencida);
  if (!p) return '';
  const boxes = productosDe('boxes').filter((b) => b.promo === p.id);
  if (!boxes.length) return '';
  const conds = (p.condiciones || []).map((c) => `<li>${esc(c)}</li>`).join('\n');
  return `<section class="section promo" id="navidad" aria-labelledby="navidad-titulo" data-promo="${esc(p.id)}">
  <div class="wrap">
    <div class="promo__head">
      <p class="promo__etiqueta">${esc(p.etiqueta)}</p>
      <h2 id="navidad-titulo">${esc(p.titulo)}</h2>
      <p class="promo__lead">${esc(p.bajada)}</p>
      <ul class="promo__conds">
${sangrar(conds, 8)}
      </ul>
    </div>
    <div class="boxes">
${sangrar(boxes.map(ficha).join('\n'), 6)}
    </div>
  </div>
</section>`;
}

function seccionEntregas() {
  const items = [];
  const item = (t, v, pend) => items.push(`<div class="info__item${pend ? ' info__item--pend' : ''}">\n  <dt>${esc(t)}</dt>\n  <dd>${v}</dd>\n</div>`);
  item('Anticipación', `<strong>${C.anticipacionHoras} horas</strong>Antes de la fecha de entrega que elijas.`);
  item('Envíos', `<strong>${esc(P.listaHumana(C.zonasEnvio))}</strong>${esc(P.cap(C.dias))}.`);

  const costos = C.costosEnvio || {};
  const conCosto = Object.keys(costos).filter((z) => costos[z] != null);
  if (conCosto.length) {
    const lineas = Object.keys(costos).map((z) => `<span class="info__linea">${esc(z)}: ${costos[z] != null ? esc(P.formatoPrecio(costos[z])) : 'a consultar'}</span>`).join('');
    item('Costo de envío', `<strong>${lineas}</strong>`);
  } else {
    item('Costo de envío', `${consultar()} al encargar.`, true);
  }

  if (C.retiro) {
    const donde = C.zonaRetiro ? `Zona de retiro: ${esc(C.zonaRetiro)}.` : 'Consultá el punto de retiro al encargar.';
    item('Retiro', `<strong>${esc(P.cap(C.dias))}</strong>${donde}`);
  }

  if (!vacio(C.mediosPago)) item('Medios de pago', `<strong>${esc(P.listaHumana(C.mediosPago))}</strong>`);
  else item('Medios de pago', `${consultar()} al hacer tu pedido.`, true);

  if (C.horarios) item('Horarios', `<strong>${esc(C.horarios)}</strong>`);

  const ig = D.contacto.instagram;
  item('Pedidos', P.waOK
    ? `<strong>WhatsApp ${esc(D.contacto.whatsapp.visible)}</strong>O por mensaje directo en <a class="tap" ${linkExterno(ig.url)}>Instagram</a>.`
    : `<strong>Instagram</strong><a class="tap" ${linkExterno(ig.url)}>@${esc(ig.usuario)}</a>`);
  return items.join('\n');
}

function seccionPreguntas() {
  const lista = (D.preguntas || []).filter((q) => q.pregunta && !vacio(q.respuesta));
  if (!lista.length) return '';
  const items = lista.map((q) => `<details class="faq__item">
  <summary>${esc(q.pregunta)}</summary>
  <p>${esc(q.respuesta)}</p>
</details>`).join('\n');
  return `<section class="section faq" id="preguntas" aria-labelledby="preguntas-titulo">
  <div class="wrap faq__inner">
    <h2 id="preguntas-titulo">Preguntas frecuentes</h2>
    <div class="faq__lista">
${sangrar(items, 6)}
    </div>
  </div>
</section>`;
}

function seccionResenas() {
  const resenas = (D.resenas || []).filter((r) => r.texto && r.autor);
  const prensa = (D.prensa || []).filter((p) => p.medio && p.url);
  if (!resenas.length && !prensa.length) return '';
  const partes = [];
  if (resenas.length) {
    const items = resenas.map((r) => `<li>
  <figure class="resena">
    <blockquote><p>${esc(r.texto)}</p></blockquote>
    <figcaption>${esc(r.autor)}${r.detalle ? `<span>${esc(r.detalle)}</span>` : ''}</figcaption>
  </figure>
</li>`).join('\n');
    partes.push(`<h2 id="resenas-titulo">Lo que dicen quienes ya probaron</h2>\n<ul class="resenas__lista">\n${sangrar(items, 2)}\n</ul>`);
  }
  if (prensa.length) {
    const links = prensa.map((p) => `<li><a class="tap" ${linkExterno(p.url)}>${esc(p.medio)}${p.titulo ? `: ${esc(p.titulo)}` : ''}</a></li>`).join('\n');
    const titulo = resenas.length ? '<h3 class="prensa__titulo">Nos entrevistaron en</h3>' : '<h2 id="resenas-titulo" class="prensa__titulo">Nos entrevistaron en</h2>';
    partes.push(`<div class="prensa">\n  ${titulo}\n  <ul>\n${sangrar(links, 4)}\n  </ul>\n</div>`);
  }
  return `<section class="section resenas" aria-labelledby="resenas-titulo">
  <div class="wrap">
${sangrar(partes.join('\n'), 4)}
  </div>
</section>`;
}

function cabecera() {
  const base = String(D.sitio.url).replace(/\/+$/, '');
  const img = `${base}/${String(D.sitio.imagenCompartir).replace(/^\/+/, '')}`;
  return `<link rel="canonical" href="${esc(base)}/">
<meta property="og:url" content="${esc(base)}/">
<meta property="og:image" content="${esc(img)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">`;
}

/* ---------- Armar index.html ---------- */
let html = readFileSync(ruta('index.html'), 'utf8');
html = region(html, 'head', cabecera());
html = region(html, 'tartas', seccionTartas());
html = region(html, 'sabores', seccionSabores());
html = region(html, 'dulces', seccionDulces());
html = region(html, 'promo', seccionPromo());
html = region(html, 'entregas', seccionEntregas());
html = region(html, 'preguntas', seccionPreguntas());
html = region(html, 'resenas', seccionResenas());

// Datos sueltos
const datos = {
  'anticipacion': C.anticipacionHoras + ' h',
  'dias-cap': P.cap(C.dias),
  'zonas': P.listaHumana(C.zonasEnvio),
  'dias': C.dias,
  'wa-visible': D.contacto.whatsapp.visible,
  'ubicacion': D.marca.ubicacion
};
html = html.replace(/(<(\w+)\b[^>]*\bdata-dato="([\w-]+)"[^>]*>)[^<]*(<\/\2>)/g, (m, abre, tag, clave, cierra) =>
  datos[clave] != null ? abre + esc(datos[clave]) + cierra : m);
html = html.replace(/(<span data-anio>)[^<]*(<\/span>)/g, `$1${ahora.getFullYear()}$2`);
html = html.replace(/(<span data-masa-sabores="([\w]+)">)[^<]*(<\/span>)/g, (m, abre, masa, cierra) => {
  const n = P.saboresDeMasa(masa).length;
  return abre + (n ? `${n} sabores` : '') + cierra;
});

// Enlaces generales de pedido e Instagram
const generalHref = P.linkPedido(D.contacto.mensajeGeneral);
html = html.replace(/<a\b[^>]*>/g, (tag) => {
  if (/\bdata-pedido="general"/.test(tag)) return tag.replace(/href="[^"]*"/, `href="${esc(generalHref)}"`);
  if (/\bdata-instagram\b/.test(tag)) return tag.replace(/href="[^"]*"/, `href="${esc(D.contacto.instagram.url)}"`);
  return tag;
});

// Enlaces y textos de promos vencidas; WhatsApp sin verificar
html = html.replace(/<(li|span)\b([^>]*?)\bdata-promo-(link|texto)="([\w-]+)"([^>]*?)>/g, (m, tag, a, tipo, id, b) => {
  const limpio = (a + `data-promo-${tipo}="${id}"` + b).replace(/\s+hidden\b/g, '');
  const ok = P.promos[id] && P.promos[id].noVencida;
  return `<${tag}${limpio.startsWith(' ') ? '' : ' '}${limpio}${ok ? '' : ' hidden'}>`;
});
html = html.replace(/<li data-solo-wa( hidden)?>/g, P.waOK ? '<li data-solo-wa>' : '<li data-solo-wa hidden>');

// Comprobación: toda imagen referenciada tiene que existir
const faltan = [...new Set([...html.matchAll(/assets\/img\/[\w./-]+\.(?:webp|png|jpg)/g)].map((m) => m[0]))]
  .filter((f) => !existsSync(ruta(f)));
if (faltan.length) throw new Error('Faltan imágenes: ' + faltan.join(', '));

writeFileSync(ruta('index.html'), html);

/* ---------- dist/: solo lo que se publica ---------- */
const DIST = ruta('dist');
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST);
for (const f of ['index.html', 'robots.txt']) cpSync(ruta(f), join(DIST, f));
cpSync(ruta('assets'), join(DIST, 'assets'), { recursive: true });

console.log(`Build listo (${ahora.toISOString()}): ${D.sabores.length} sabores, ${D.productos.filter((p) => P.productoVisible(p)).length} productos visibles, sitio ${D.sitio.url}`);
for (const a of aviso) console.log('Aviso:', a);
