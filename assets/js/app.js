/* Frederik Gourmet — comportamiento del sitio.
   Lee todo desde window.FREDERIK (assets/js/catalogo.js). */
(function () {
  'use strict';

  var D = window.FREDERIK;
  if (!D) return;

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  var WA = D.contacto.whatsapp;
  var IG = D.contacto.instagram;
  var waOK = !!(WA && WA.verificado && WA.numero);
  var C = D.condiciones;

  /* ---------- Utilidades ---------- */
  function linkPedido(texto) {
    if (!waOK) return IG.url;
    return 'https://wa.me/' + WA.numero + '?text=' + encodeURIComponent(texto);
  }
  function listaHumana(items, conj) {
    if (items.length < 2) return items.join('');
    return items.slice(0, -1).join(', ') + ' ' + (conj || 'y') + ' ' + items[items.length - 1];
  }
  function formatoPrecio(n) {
    return '$ ' + Number(n).toLocaleString('es-UY', { maximumFractionDigits: 0 });
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function minus(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  /* ---------- Promociones vigentes ---------- */
  var ahora = new Date();
  var promos = {};
  (D.promociones || []).forEach(function (p) {
    var desde = p.desde ? new Date(p.desde) : null;
    var hasta = p.hasta ? new Date(p.hasta) : null;
    // Sin fecha de cierre no hay vigencia clara: no se muestra.
    p.vigente = !!hasta && ahora <= hasta && (!desde || ahora >= desde);
    promos[p.id] = p;
  });
  function productoVisible(prod) {
    return !prod.promo || (promos[prod.promo] && promos[prod.promo].vigente);
  }

  /* ---------- Datos sueltos en la página ---------- */
  var datos = {
    'anticipacion': C.anticipacionHoras + ' h',
    'dias-cap': cap(C.dias),
    'zonas': listaHumana(C.zonasEnvio),
    'dias': C.dias,
    'wa-visible': WA.visible,
    'ubicacion': D.marca.ubicacion
  };
  $$('[data-dato]').forEach(function (e) {
    var v = datos[e.getAttribute('data-dato')];
    if (v) e.textContent = v;
  });
  $$('[data-anio]').forEach(function (e) { e.textContent = ahora.getFullYear(); });

  $$('[data-instagram]').forEach(function (a) { a.href = IG.url; });
  $$('[data-pedido="general"]').forEach(function (a) {
    a.href = linkPedido(D.contacto.mensajeGeneral);
    if (!waOK) {
      a.setAttribute('aria-label', 'Consultar por Instagram');
      $$('.only-wide, .only-narrow', a).forEach(function (s) { s.textContent = s.classList.contains('only-wide') ? 'Consultar por Instagram' : 'Consultar'; });
    }
  });
  if (!waOK) $$('[data-solo-wa]').forEach(function (e) { e.hidden = true; });

  /* ---------- Promo en la página ---------- */
  $$('[data-promo]').forEach(function (sec) {
    var p = promos[sec.getAttribute('data-promo')];
    if (!p || !p.vigente) { sec.hidden = true; return; }
    sec.hidden = false;
    $('[data-promo-etiqueta]', sec).textContent = p.etiqueta;
    $('[data-promo-titulo]', sec).textContent = p.titulo;
    $('[data-promo-bajada]', sec).textContent = p.bajada;
    var ul = $('[data-promo-condiciones]', sec);
    p.condiciones.forEach(function (c) { ul.appendChild(el('li', null, c)); });
  });
  $$('[data-promo-link], [data-promo-texto]').forEach(function (e) {
    var id = e.getAttribute('data-promo-link') || e.getAttribute('data-promo-texto');
    if (!promos[id] || !promos[id].vigente) e.hidden = true;
  });

  /* ---------- Modelo: productos, sabores y masas ---------- */
  var productos = {};
  D.productos.forEach(function (p) { productos[p.id] = p; });
  var tartaPorTamano = {};
  D.productos.forEach(function (p) { if (p.tarta) tartaPorTamano[p.tarta] = p; });

  var grupos = {};
  (D.gruposDeMasa || []).forEach(function (g) { grupos[g.id] = g; });
  var sabores = {};
  (D.sabores || []).forEach(function (s) { sabores[s.id] = s; });

  function saboresDe(prod) {
    if (!prod.tarta) return [];
    return (D.sabores || []).filter(function (s) { return s.tamanos.indexOf(prod.tarta) !== -1; });
  }
  function masasDeSabor(sabor) {
    return sabor ? grupos[sabor.grupo].masas : [];
  }

  /* Selección: { sabor, masa, sin, cantidad } (cualquiera puede faltar) */
  function precioSabor(sabor, prod) {
    var v = sabor && sabor.precios ? sabor.precios[prod.tarta] : null;
    return v != null ? v : null;
  }
  function precioDe(prod, sel) {
    if (sel && sel.cantidad && sel.cantidad.precio != null) return sel.cantidad.precio;
    if (prod.tarta && sel && sel.sabor) return precioSabor(sel.sabor, prod);
    return prod.precio;
  }
  // Precio más bajo de una tarta entre sus sabores con precio
  function precioDesde(prod) {
    if (!prod.tarta) return prod.precio;
    var ps = saboresDe(prod).map(function (s) { return precioSabor(s, prod); }).filter(function (v) { return v != null; });
    return ps.length ? Math.min.apply(null, ps) : prod.precio;
  }
  function textoPrecio(n, prod) {
    return formatoPrecio(n) + (prod.porUnidad ? ' c/u' : '');
  }

  function frasePedido(prod, sel) {
    sel = sel || {};
    var txt = sel.cantidad ? sel.cantidad.enMensaje : prod.enMensaje;
    if (sel.sabor) {
      var s = sel.sabor;
      txt += ' de ' + (sel.sin && s.sin ? s.sin.enMensaje : minus(s.nombre));
      if (sel.masa) txt += ', ' + D.masas[sel.masa].enMensaje;
    }
    return txt;
  }

  function preguntaDe(prod, sel) {
    if (prod.tarta && !(sel && sel.sabor)) return precioDesde(prod) != null ? '' : '¿Me pasan los sabores disponibles y el precio?';
    if (precioDe(prod, sel) != null) return '';
    return prod.pregunta || '¿Me pasan el precio?';
  }

  function fechaLegible(iso) {
    var p = iso.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return 'el ' + d.toLocaleDateString('es-UY', { weekday: 'long' }) + ' ' + p[2] + '/' + p[1];
  }
  function fraseFecha(fechaISO, prod) {
    var promo = prod && prod.promo && promos[prod.promo];
    if (promo && promo.fechaEntrega) return 'Es para el ' + promo.fechaEntrega + '. ¿Les queda cupo?';
    return fechaISO ? '¿Tienen disponibilidad para ' + fechaLegible(fechaISO) + '?'
                    : '¿Qué fechas tienen disponibles?';
  }

  function armarMensaje(prod, sel, fechaISO) {
    var txt = 'Hola, quisiera encargar ' + frasePedido(prod, sel) + '. ' + fraseFecha(fechaISO, prod);
    var preg = preguntaDe(prod, sel);
    return preg ? txt + ' ' + preg : txt;
  }

  /* ---------- Fichas del catálogo ---------- */
  (D.categorias || []).forEach(function (cat) {
    var t = $('[data-cat-titulo="' + cat.id + '"]');
    var b = $('[data-cat-bajada="' + cat.id + '"]');
    if (t && cat.titulo) t.textContent = cat.titulo;
    if (b) { b.textContent = cat.bajada || ''; b.hidden = !cat.bajada; }
  });

  // Ficha de producto: foto, nombre, medida, precio y botón juntos.
  function crearCard(prod) {
    var card = el('article', 'producto');
    card.id = 'producto-' + prod.id;

    var media = el('div', 'producto__media');
    if (prod.foto) {
      var f = prod.foto;
      var apaisada = f.formato === '3x2';
      var img = document.createElement('img');
      img.src = 'assets/img/' + f.archivo + '-' + f.anchos[0] + '.webp';
      img.srcset = f.anchos.map(function (w) { return 'assets/img/' + f.archivo + '-' + w + '.webp ' + w + 'w'; }).join(', ');
      img.sizes = apaisada ? '(min-width: 900px) 600px, 100vw' : '(min-width: 1160px) 540px, (min-width: 680px) 46vw, 100vw';
      img.width = apaisada ? 1000 : 800; img.height = apaisada ? 667 : 1000;
      img.loading = 'lazy'; img.decoding = 'async';
      img.alt = f.alt;
      media.appendChild(img);
    } else {
      // Ficha tipográfica: sin foto real del producto, no usamos una de otro.
      card.classList.add('producto--tipo');
      var t = el('div', 'producto__tipo');
      t.setAttribute('aria-hidden', 'true');
      t.appendChild(el('span', 'producto__tipo-nombre', prod.nombre));
      var logo = document.createElement('img');
      logo.src = 'assets/img/logo-crema.png'; logo.alt = ''; logo.width = 180; logo.height = 78; logo.loading = 'lazy';
      t.appendChild(logo);
      media.appendChild(t);
    }
    card.appendChild(media);

    var info = el('div', 'producto__info');
    info.appendChild(el('h3', 'producto__nombre', prod.nombre));
    if (prod.medida) info.appendChild(el('p', 'producto__medida', prod.medida));
    if (prod.descripcion) info.appendChild(el('p', 'producto__desc', prod.descripcion));

    if (prod.tarta) {
      var lista = saboresDe(prod);
      var masas = {};
      lista.forEach(function (s) { masasDeSabor(s).forEach(function (m) { masas[m] = true; }); });
      var resumen = el('p', 'producto__sabores');
      var a = el('a', null, lista.length + ' sabores');
      a.href = '#sabores';
      resumen.appendChild(a);
      resumen.appendChild(document.createTextNode(' en masa de ' + listaHumana(Object.keys(masas).map(function (m) { return minus(D.masas[m].nombre); }), 'o')));
      info.appendChild(resumen);
    }

    var pie = el('div', 'producto__pie');
    var pr = precioDesde(prod);
    pie.appendChild(pr != null ? el('p', 'precio', (prod.tarta || prod.cantidades ? 'Desde ' : '') + textoPrecio(pr, prod))
                               : el('p', 'precio precio--consultar', 'Consultá el precio'));
    var btn = el('a', 'btn btn--primary', waOK ? 'Encargar' : 'Consultar');
    btn.target = '_blank'; btn.rel = 'noopener';
    btn.href = linkPedido(armarMensaje(prod, null, ''));
    btn.setAttribute('data-encargar', prod.id);
    btn.setAttribute('aria-label', (waOK ? 'Encargar ' : 'Consultar ') + prod.nombre);
    pie.appendChild(btn);
    info.appendChild(pie);
    card.appendChild(info);
    return card;
  }

  $$('[data-categoria]').forEach(function (cont) {
    var cat = cont.getAttribute('data-categoria');
    var lista = D.productos.filter(function (p) { return p.categoria === cat && productoVisible(p); });
    lista.forEach(function (p) { cont.appendChild(crearCard(p)); });
    // Evitar secciones vacías
    var sec = cont.closest('[data-seccion-categoria]');
    if (sec && !lista.length) sec.hidden = true;
    if (!lista.length) cont.hidden = true;
  });

  /* ---------- Menú de sabores ---------- */
  var contSabores = $('[data-sabores]');
  var grande = tartaPorTamano.grande;
  if (contSabores && grande && (D.sabores || []).length) {
    (D.gruposDeMasa || []).forEach(function (g) {
      var delGrupo = D.sabores.filter(function (s) { return s.grupo === g.id; });
      if (!delGrupo.length) return;
      var bloque = el('section', 'carta__grupo');
      var hid = 'grupo-' + g.id;
      bloque.setAttribute('aria-labelledby', hid);
      var h = el('h3', null, g.titulo); h.id = hid;
      bloque.appendChild(h);
      var ul = el('ul', 'carta__lista');
      delGrupo.forEach(function (s) {
        var li = el('li', 'sabor');
        var txt = el('div', 'sabor__txt');
        txt.appendChild(el('span', 'sabor__nombre', s.nombre));
        var notas = [];
        if (s.detalle) notas.push(s.detalle);
        if (s.sin) notas.push('También ' + minus(s.sin.etiqueta));
        if (notas.length) txt.appendChild(el('span', 'sabor__nota', notas.join('. ')));
        var ind = tartaPorTamano.individual;
        if (s.tamanos.indexOf('individual') !== -1 && ind) {
          var pi = precioSabor(s, ind);
          txt.appendChild(el('span', 'sabor__ind', 'Individual' + (pi != null ? ' ' + textoPrecio(pi, ind) : '')));
        }
        li.appendChild(txt);
        var prodSabor = s.tamanos.indexOf('grande') !== -1 ? grande : tartaPorTamano[s.tamanos[0]];
        var pg = precioSabor(s, prodSabor);
        li.appendChild(el('span', 'sabor__precio' + (pg == null ? ' sabor__precio--consultar' : ''), pg != null ? formatoPrecio(pg) : 'A consultar'));
        var b = el('a', 'sabor__btn');
        b.textContent = waOK ? 'Encargar' : 'Consultar';
        b.appendChild(el('span', 'sr-only', ' ' + s.nombre));
        b.target = '_blank'; b.rel = 'noopener';
        b.href = linkPedido(armarMensaje(prodSabor, { sabor: s, masa: masasDeSabor(s)[0] }, ''));
        b.setAttribute('data-encargar', prodSabor.id);
        b.setAttribute('data-sabor', s.id);
        li.appendChild(b);
        ul.appendChild(li);
      });
      bloque.appendChild(ul);
      contSabores.appendChild(bloque);
    });
    contSabores.closest('.carta').hidden = false;
  }

  // Debajo de cada foto de masa: cuántos sabores se hacen en ella
  $$('[data-masa-sabores]').forEach(function (e) {
    var m = e.getAttribute('data-masa-sabores');
    var n = (D.sabores || []).filter(function (s) { return grupos[s.grupo].masas.indexOf(m) !== -1; }).length;
    e.textContent = n ? n + ' sabores' : '';
  });

  /* ---------- Bloque de entregas y pagos ---------- */
  var info = $('[data-info]');
  if (info) {
    var consultar = waOK
      ? '<a href="' + linkPedido('Hola, quisiera hacer una consulta.') + '" target="_blank" rel="noopener">Consultanos por WhatsApp</a>'
      : '<a href="' + IG.url + '" target="_blank" rel="noopener">Consultanos por Instagram</a>';
    var items = [
      { t: 'Anticipación', v: '<strong>' + C.anticipacionHoras + ' horas</strong>Antes de la fecha de entrega que elijas.' },
      { t: 'Envíos', v: '<strong>' + listaHumana(C.zonasEnvio) + '</strong>' + cap(C.dias) + '.' },
      { t: 'Costo de envío', v: C.costoEnvio ? '<strong>' + C.costoEnvio + '</strong>' : consultar + ' al encargar.', pend: !C.costoEnvio },
      { t: 'Retiro', v: C.retiro ? '<strong>' + cap(C.dias) + '</strong>' + (C.puntoRetiro ? C.puntoRetiro : 'Consultá el punto de retiro al encargar.') : null },
      { t: 'Medios de pago', v: C.mediosPago ? '<strong>' + C.mediosPago + '</strong>' : consultar + ' al hacer tu pedido.', pend: !C.mediosPago },
      { t: 'Pedidos', v: waOK ? '<strong>WhatsApp ' + WA.visible + '</strong>O por mensaje directo en <a href="' + IG.url + '" target="_blank" rel="noopener">Instagram</a>.' : '<strong>Instagram</strong><a href="' + IG.url + '" target="_blank" rel="noopener">@' + IG.usuario + '</a>' }
    ];
    if (C.horarios) items.push({ t: 'Horarios', v: '<strong>' + C.horarios + '</strong>' });
    items.forEach(function (it) {
      if (!it.v) return;
      var d = el('div', 'info__item' + (it.pend ? ' info__item--pend' : ''));
      d.innerHTML = '<dt></dt><dd>' + it.v + '</dd>';
      $('dt', d).textContent = it.t;
      info.appendChild(d);
    });
  }

  /* ---------- Diálogo de pedido ---------- */
  var dlg = $('#pedido');
  var soportaDialog = dlg && typeof dlg.showModal === 'function';

  var campo = {
    tamano: $('[data-campo-tamano]'), sabor: $('[data-campo-sabor]'), masa: $('[data-campo-masa]'),
    sin: $('[data-campo-sin]'), cantidad: $('[data-campo-cantidad]')
  };
  var fTamano = $('[data-pedido-tamano]');
  var fSabor = $('[data-pedido-sabor]');
  var fSaborDet = $('[data-pedido-sabor-detalle]');
  var fMasa = $('[data-pedido-masa]');
  var fSin = $('[data-pedido-sin]');
  var fCantidad = $('[data-pedido-cantidad]');
  var fFecha = $('[data-pedido-fecha]');
  var campoFecha = $('[data-campo-fecha]');
  var avisoPromo = $('[data-pedido-aviso]');
  var fMsg = $('[data-pedido-mensaje]');
  var fEnviar = $('[data-pedido-enviar]');
  var fPrecio = $('[data-pedido-precio]');

  var actual = null;
  var editado = false;
  var previo = { fecha: '', frase: '' };

  function isoLocal(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  var minFecha = new Date(ahora.getTime() + C.anticipacionHoras * 3600 * 1000);
  if (fFecha) fFecha.min = isoLocal(minFecha);

  function chips(cont, nombre, opciones, elegida) {
    cont.innerHTML = '';
    opciones.forEach(function (o) {
      var lab = el('label', 'chip');
      var inp = document.createElement('input');
      inp.type = 'radio'; inp.name = nombre; inp.value = o.id; inp.checked = o.id === elegida;
      lab.appendChild(inp);
      lab.appendChild(el('span', null, o.nombre));
      cont.appendChild(lab);
    });
  }
  function valorChip(cont) {
    var i = $('input:checked', cont);
    return i ? i.value : null;
  }

  function seleccion() {
    var sel = {};
    if (actual.tarta) {
      sel.sabor = sabores[fSabor.value] || null;
      var m = valorChip(fMasa);
      sel.masa = sel.sabor && masasDeSabor(sel.sabor).indexOf(m) !== -1 ? m : (sel.sabor ? masasDeSabor(sel.sabor)[0] : null);
      sel.sin = !!(sel.sabor && sel.sabor.sin && fSin.checked);
    }
    if (actual.cantidades) {
      var c = valorChip(fCantidad);
      sel.cantidad = actual.cantidades.opciones.filter(function (o) { return o.id === c; })[0] || actual.cantidades.opciones[0];
    }
    return sel;
  }

  // Rearma los campos que dependen del producto y del sabor elegido.
  function pintarCampos(saborId, masaId) {
    var esTarta = !!actual.tarta;
    $('[data-pedido-nombre]').textContent = actual.nombre;

    // Tamaño (solo si hay más de una tarta)
    var tamanos = Object.keys(tartaPorTamano);
    campo.tamano.hidden = !(esTarta && tamanos.length > 1);
    if (!campo.tamano.hidden) {
      chips(fTamano, 'pedido-tamano', tamanos.map(function (k) {
        return { id: tartaPorTamano[k].id, nombre: tartaPorTamano[k].nombreCorto || tartaPorTamano[k].nombre };
      }), actual.id);
    }

    // Sabor, agrupado por masa
    campo.sabor.hidden = !esTarta;
    fSabor.innerHTML = '';
    if (esTarta) {
      var lista = saboresDe(actual);
      if (!lista.some(function (s) { return s.id === saborId; })) saborId = lista[0] && lista[0].id;
      (D.gruposDeMasa || []).forEach(function (g) {
        var delGrupo = lista.filter(function (s) { return s.grupo === g.id; });
        if (!delGrupo.length) return;
        var og = document.createElement('optgroup');
        og.label = g.titulo;
        delGrupo.forEach(function (s) {
          var op = el('option', null, s.nombre);
          op.value = s.id; op.selected = s.id === saborId;
          og.appendChild(op);
        });
        fSabor.appendChild(og);
      });
      pintarMasa(masaId);
    } else {
      campo.masa.hidden = true;
      campo.sin.hidden = true;
      fSaborDet.hidden = true;
    }

    // Cantidad
    campo.cantidad.hidden = !actual.cantidades;
    if (actual.cantidades) {
      var antes = valorChip(fCantidad);
      $('[data-pedido-cantidad-label]').textContent = actual.cantidades.nombre;
      chips(fCantidad, 'pedido-cantidad', actual.cantidades.opciones, antes && actual.cantidades.opciones.some(function (o) { return o.id === antes; }) ? antes : actual.cantidades.opciones[0].id);
      $('[data-pedido-cantidad-ayuda]').textContent = actual.cantidades.ayuda || '';
    }
  }

  function pintarMasa(masaId) {
    var s = sabores[fSabor.value];
    var masas = masasDeSabor(s);
    if (masas.indexOf(masaId) === -1) masaId = valorChip(fMasa);
    if (masas.indexOf(masaId) === -1) masaId = masas[0];
    campo.masa.hidden = !masas.length;
    chips(fMasa, 'pedido-masa', masas.map(function (m) { return { id: m, nombre: D.masas[m].nombre }; }), masaId);

    var detalle = s && s.detalle;
    fSaborDet.hidden = !detalle;
    fSaborDet.textContent = detalle ? detalle + '.' : '';

    campo.sin.hidden = !(s && s.sin);
    if (s && s.sin) $('[data-pedido-sin-texto]').textContent = s.sin.etiqueta;
    else fSin.checked = false;
  }

  function refrescarMensaje() {
    var sel = seleccion();
    var fecha = fraseFecha(fFecha.value, actual);
    var frase = frasePedido(actual, sel);
    if (!editado) {
      fMsg.value = armarMensaje(actual, sel, fFecha.value);
    } else {
      // Si la persona editó el texto, solo reemplazamos las frases que armamos nosotros.
      if (previo.fecha && previo.fecha !== fecha) fMsg.value = fMsg.value.replace(previo.fecha, fecha);
      if (previo.frase && previo.frase !== frase) fMsg.value = fMsg.value.replace(previo.frase, frase);
    }
    previo.fecha = fecha; previo.frase = frase;
    var pr = precioDe(actual, sel);
    fPrecio.hidden = pr == null;
    fPrecio.textContent = pr == null ? '' : (actual.porUnidad ? 'Precio por unidad: ' : 'Precio: ') + formatoPrecio(pr);
    fEnviar.href = linkPedido(fMsg.value.trim() || armarMensaje(actual, sel, ''));
  }

  function abrirPedido(prodId, saborId) {
    actual = productos[prodId];
    editado = false;
    previo = { fecha: '', frase: '' };
    fSin.checked = false;
    fCantidad.innerHTML = '';
    fMasa.innerHTML = '';
    pintarCampos(saborId, null);

    // Con fecha de entrega fija (promo), no se elige fecha: se avisa en el diálogo.
    var promo = actual.promo && promos[actual.promo];
    var fija = !!(promo && promo.fechaEntrega);
    campoFecha.hidden = fija;
    avisoPromo.hidden = !fija;
    if (fija) avisoPromo.textContent = 'Entregas para el ' + promo.fechaEntrega + '. Agendamos hasta el ' + promo.hasta.slice(8, 10) + '/' + promo.hasta.slice(5, 7) + ' inclusive.';
    fFecha.value = '';
    $('[data-pedido-enviar-texto]').textContent = waOK ? 'Abrir WhatsApp' : 'Consultar por Instagram';
    refrescarMensaje();
    dlg.showModal();
    // Foco en el primer campo para quien navega con teclado
    var primero = actual.tarta ? fSabor : (actual.cantidades ? $("input", fCantidad) : (fija ? fMsg : fFecha));
    primero.focus({ preventScroll: true });
  }

  if (soportaDialog) {
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-encargar]');
      if (!b) return;
      e.preventDefault();
      abrirPedido(b.getAttribute('data-encargar'), b.getAttribute('data-sabor'));
    });
    fTamano.addEventListener('change', function () {
      var saborId = fSabor.value;
      var masaId = valorChip(fMasa);
      actual = productos[valorChip(fTamano)];
      pintarCampos(saborId, masaId);
      refrescarMensaje();
    });
    fSabor.addEventListener('change', function () { pintarMasa(valorChip(fMasa)); refrescarMensaje(); });
    [fMasa, fCantidad].forEach(function (c) { c.addEventListener('change', refrescarMensaje); });
    fSin.addEventListener('change', refrescarMensaje);
    fFecha.addEventListener('change', refrescarMensaje);
    fMsg.addEventListener('input', function () { editado = true; refrescarMensaje(); });
    fEnviar.addEventListener('click', function () {
      if (!waOK) {
        // Instagram no recibe texto prearmado: copiamos el mensaje para pegarlo.
        if (navigator.clipboard) navigator.clipboard.writeText(fMsg.value).catch(function () {});
      }
      setTimeout(function () { dlg.close(); }, 150);
    });
  }

  /* ---------- Menú móvil ---------- */
  var sheet = $('#menu-movil');
  var abrirMenu = $('[data-abrir-menu]');
  if (sheet && typeof sheet.showModal === 'function') {
    abrirMenu.addEventListener('click', function () { sheet.showModal(); abrirMenu.setAttribute('aria-expanded', 'true'); });
    sheet.addEventListener('close', function () { abrirMenu.setAttribute('aria-expanded', 'false'); });
  } else if (abrirMenu) {
    abrirMenu.addEventListener('click', function () { location.hash = '#tartas'; });
  }

  // Cerrar diálogos: botones, enlaces internos y clic en el fondo
  $$('dialog').forEach(function (d) {
    d.addEventListener('click', function (e) {
      if (e.target === d) {
        var r = d.getBoundingClientRect();
        var fuera = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        if (fuera) { d.close(); return; }
      }
      if (e.target.closest('[data-cerrar]')) d.close();
    });
  });

  /* ---------- Botón flotante ---------- */
  var fab = $('[data-fab]');
  if (fab && 'IntersectionObserver' in window) {
    // Se oculta donde ya hay botones propios: hero, catálogo, promo y footer.
    var zonas = $$('.hero, .catalog, .promo, .footer').filter(function (z) { return !z.hidden; });
    var visibles = new Set();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) visibles.add(en.target); else visibles.delete(en.target);
      });
      fab.setAttribute('data-oculto', visibles.size > 0 ? 'true' : 'false');
    }, { rootMargin: '0px 0px -10% 0px' });
    zonas.forEach(function (z) { io.observe(z); });
    fab.setAttribute('data-oculto', 'true');
  }
})();
