/* Frederik Gourmet — comportamiento del sitio.
   El contenido (fichas, menú, precios, entregas) ya viene escrito en index.html por el build.
   Este archivo solo mejora la página: diálogo de pedido, menú móvil y promos vencidas.
   Sin JavaScript, cada «Encargar» sigue siendo un enlace directo a WhatsApp. */
(function () {
  'use strict';

  var D = window.FREDERIK;
  if (!D || !window.FrederikPedido) return;
  var P = window.FrederikPedido(D, new Date());

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  var productos = {};
  D.productos.forEach(function (p) { productos[p.id] = p; });
  var sabores = {};
  (D.sabores || []).forEach(function (s) { sabores[s.id] = s; });

  /* ---------- Promos: el build las deja visibles; acá se ocultan si vencieron ---------- */
  $$('[data-promo]').forEach(function (e) {
    var p = P.promos[e.getAttribute('data-promo')];
    if (!p || !p.vigente) { e.hidden = true; return; }
    // Promo visible pero con los pedidos cerrados: sin botón de encargar
    if (p.cerrada) {
      $$('[data-encargar]', e).forEach(function (b) {
        b.replaceWith(el('p', 'producto__cerrado', 'Sin cupo: ya cerramos los pedidos.'));
      });
    }
  });
  $$('[data-promo-link], [data-promo-texto]').forEach(function (e) {
    var id = e.getAttribute('data-promo-link') || e.getAttribute('data-promo-texto');
    if (!P.promos[id] || !P.promos[id].vigente) e.hidden = true;
  });

  /* ---------- Diálogo de pedido ---------- */
  var dlg = $('#pedido');
  var soportaDialog = dlg && typeof dlg.showModal === 'function';

  var campo = {
    tamano: $('[data-campo-tamano]'), sabor: $('[data-campo-sabor]'), masa: $('[data-campo-masa]'),
    sin: $('[data-campo-sin]'), cantidad: $('[data-campo-cantidad]'),
    fecha: $('[data-campo-fecha]'), mensaje: $('[data-campo-mensaje]')
  };
  var fTamano = $('[data-pedido-tamano]');
  var fSabor = $('[data-pedido-sabor]');
  var fSaborDet = $('[data-pedido-sabor-detalle]');
  var fMasa = $('[data-pedido-masa]');
  var fSin = $('[data-pedido-sin]');
  var fCantidad = $('[data-pedido-cantidad]');
  var fFecha = $('[data-pedido-fecha]');
  var fFechaAyuda = $('[data-pedido-fecha-ayuda]');
  var ayudaFechaOriginal = fFechaAyuda ? fFechaAyuda.innerHTML : '';
  var avisoPromo = $('[data-pedido-aviso]');
  var fMsg = $('[data-pedido-mensaje]');
  var fEnviar = $('[data-pedido-enviar]');
  var fPrecio = $('[data-pedido-precio]');

  var actual = null;
  var editado = false;
  var previo = { fecha: '', frase: '' };
  var promoCerrada = false;

  if (fFecha) fFecha.min = P.minFechaISO;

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
      var masas = P.masasDeSabor(sel.sabor);
      sel.masa = masas.indexOf(m) !== -1 ? m : (masas[0] || null);
      sel.sin = !!(sel.sabor && sel.sabor.sin && fSin.checked);
    }
    if (actual.cantidades) {
      var c = valorChip(fCantidad);
      sel.cantidad = actual.cantidades.opciones.filter(function (o) { return o.id === c; })[0] || actual.cantidades.opciones[0];
    }
    return sel;
  }

  // Valida la fecha elegida: marca el campo (aria-invalid + texto de ayuda) y la devuelve solo si sirve.
  function fechaValida() {
    if (!fFecha || campo.fecha.hidden) return '';
    var v = fFecha.value;
    // Fecha a medio escribir: el navegador la deja vacía pero marca badInput
    var error = (!v && fFecha.validity && fFecha.validity.badInput) ? 'Revisá la fecha: no está completa.' : P.errorFecha(v);
    if (error) {
      fFecha.setAttribute('aria-invalid', 'true');
      fFechaAyuda.textContent = error;
      fFechaAyuda.classList.add('field__help--error');
      return '';
    }
    fFecha.removeAttribute('aria-invalid');
    if (fFechaAyuda.classList.contains('field__help--error')) {
      fFechaAyuda.innerHTML = ayudaFechaOriginal;
      fFechaAyuda.classList.remove('field__help--error');
    }
    return v;
  }

  function pintarCampos(saborId, masaId) {
    var esTarta = !!actual.tarta;
    $('[data-pedido-nombre]').textContent = actual.nombre;

    var tamanos = Object.keys(P.tartaPorTamano);
    campo.tamano.hidden = !(esTarta && tamanos.length > 1);
    if (!campo.tamano.hidden) {
      chips(fTamano, 'pedido-tamano', tamanos.map(function (k) {
        var t = P.tartaPorTamano[k];
        return { id: t.id, nombre: t.nombreCorto || t.nombre };
      }), actual.id);
    }

    campo.sabor.hidden = !esTarta;
    fSabor.innerHTML = '';
    if (esTarta) {
      var lista = P.saboresDe(actual);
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

    campo.cantidad.hidden = !actual.cantidades;
    if (actual.cantidades) {
      var antes = valorChip(fCantidad);
      $('[data-pedido-cantidad-label]').textContent = actual.cantidades.nombre;
      var vale = antes && actual.cantidades.opciones.some(function (o) { return o.id === antes; });
      chips(fCantidad, 'pedido-cantidad', actual.cantidades.opciones, vale ? antes : actual.cantidades.opciones[0].id);
      $('[data-pedido-cantidad-ayuda]').textContent = actual.cantidades.ayuda || '';
    }
  }

  function pintarMasa(masaId) {
    var s = sabores[fSabor.value];
    var masas = P.masasDeSabor(s);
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

  // «Precio: $ 1.490» o, en individuales, «6 unidades: $ 2.100 ($ 350 c/u)»
  function textoPrecio(sel) {
    var pr = P.precioDe(actual, sel);
    if (pr == null) return '';
    if (!actual.porUnidad) return 'Precio: ' + P.formatoPrecio(pr);
    var unidades = sel.cantidad && sel.cantidad.unidades ? sel.cantidad.unidades : actual.cajaDe;
    if (!unidades) return 'Precio por unidad: ' + P.formatoPrecio(pr);
    return unidades + ' unidades: ' + P.formatoPrecio(pr * unidades) + ' (' + P.formatoPrecio(pr) + ' c/u)';
  }

  function refrescarMensaje() {
    var sel = seleccion();
    var fechaOK = fechaValida();
    var fecha = P.fraseFecha(fechaOK, actual);
    var frase = P.frasePedido(actual, sel);
    if (!editado) {
      fMsg.value = P.armarMensaje(actual, sel, fechaOK);
    } else {
      // Si la persona editó el texto, solo reemplazamos las frases que armamos nosotros.
      if (previo.fecha && previo.fecha !== fecha) fMsg.value = fMsg.value.replace(previo.fecha, fecha);
      if (previo.frase && previo.frase !== frase) fMsg.value = fMsg.value.replace(previo.frase, frase);
    }
    previo.fecha = fecha; previo.frase = frase;
    var txt = promoCerrada ? '' : textoPrecio(sel);
    fPrecio.hidden = !txt;
    fPrecio.textContent = txt;
    fEnviar.href = P.linkPedido(fMsg.value.trim() || P.armarMensaje(actual, sel, ''));
  }

  function abrirPedido(prodId, saborId) {
    actual = productos[prodId];
    if (!actual) return false;
    editado = false;
    previo = { fecha: '', frase: '' };
    fSin.checked = false;
    fCantidad.innerHTML = '';
    fMasa.innerHTML = '';
    pintarCampos(saborId, null);

    // Promo con fecha única de entrega: no se elige fecha; si ya cerró, no se encarga.
    var promo = P.promoDe(actual);
    var fija = !!(promo && promo.entrega);
    promoCerrada = !!(promo && promo.cerrada);
    campo.fecha.hidden = fija;
    avisoPromo.hidden = !fija && !promoCerrada;
    if (promoCerrada) {
      avisoPromo.textContent = 'No hay más cupo: los pedidos' + (promo.entrega ? ' para el ' + P.ddmm(promo.entrega) : '') + ' cerraron el ' + P.ddmm(promo.cierreISO) + '.';
    } else if (fija) {
      avisoPromo.textContent = 'Entrega el ' + P.ddmm(promo.entrega) + '. Agendamos hasta el ' + P.ddmm(promo.cierreISO) + ' inclusive.';
    }
    campo.mensaje.hidden = promoCerrada;
    fEnviar.hidden = promoCerrada;

    fFecha.value = '';
    $('[data-pedido-enviar-texto]').textContent = P.waOK ? 'Abrir WhatsApp' : 'Consultar por Instagram';
    refrescarMensaje();
    dlg.showModal();
    var primero = actual.tarta ? fSabor : (actual.cantidades ? $('input', fCantidad) : (fija || promoCerrada ? $('.order__close', dlg) : fFecha));
    primero.focus({ preventScroll: true });
    return true;
  }

  if (soportaDialog) {
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-encargar]');
      if (!b) return;
      if (abrirPedido(b.getAttribute('data-encargar'), b.getAttribute('data-sabor'))) e.preventDefault();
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
    // change: al elegir en el calendario; blur: al terminar de escribirla a mano
    fFecha.addEventListener('change', refrescarMensaje);
    fFecha.addEventListener('blur', refrescarMensaje);
    fMsg.addEventListener('input', function () { editado = true; refrescarMensaje(); });
    fEnviar.addEventListener('click', function () {
      if (!P.waOK && navigator.clipboard) {
        // Instagram no recibe texto prearmado: copiamos el mensaje para pegarlo.
        navigator.clipboard.writeText(fMsg.value).catch(function () {});
      }
      setTimeout(function () { dlg.close(); }, 150);
    });
  }

  /* ---------- Menú móvil ---------- */
  var sheet = $('#menu-movil');
  var abrirMenu = $('[data-abrir-menu]');
  if (sheet && abrirMenu && typeof sheet.showModal === 'function') {
    abrirMenu.hidden = false;
    abrirMenu.addEventListener('click', function () { sheet.showModal(); abrirMenu.setAttribute('aria-expanded', 'true'); });
    sheet.addEventListener('close', function () { abrirMenu.setAttribute('aria-expanded', 'false'); });
  }

  /* ---------- Diálogos: cerrar, y ocultar la barra de pedido mientras hay uno abierto ---------- */
  $$('dialog').forEach(function (d) {
    d.addEventListener('click', function (e) {
      if (e.target === d) {
        var r = d.getBoundingClientRect();
        var fuera = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        if (fuera) { d.close(); return; }
      }
      if (e.target.closest('[data-cerrar]')) d.close();
    });
    // Respaldo de body:has(dialog[open]) para navegadores sin :has
    new MutationObserver(function () {
      document.documentElement.classList.toggle('con-dialogo', $$('dialog[open]').length > 0);
    }).observe(d, { attributes: true, attributeFilter: ['open'] });
  });
})();
