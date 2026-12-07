/* Frederik Gourmet — reglas de pedido compartidas.
   Lo usan el build (scripts/build.mjs, en Node) y la página (app.js, en el navegador),
   así el texto de cada mensaje de WhatsApp y cada precio salen del mismo lugar.
   No toca el DOM: solo recibe los datos de catalogo.js y la fecha de hoy. */
(function (global) {
  'use strict';

  function crear(D, ahora) {
    ahora = ahora || new Date();
    var WA = D.contacto.whatsapp;
    var IG = D.contacto.instagram;
    var C = D.condiciones;
    var waOK = !!(WA && WA.verificado && WA.numero);

    function linkPedido(texto) {
      if (!waOK) return IG.url;
      return 'https://wa.me/' + WA.numero + '?text=' + encodeURIComponent(texto);
    }
    function listaHumana(items, conj) {
      if (items.length < 2) return items.join('');
      return items.slice(0, -1).join(', ') + ' ' + (conj || 'y') + ' ' + items[items.length - 1];
    }
    // «$ 1.490», con punto de miles fijo (no depende del idioma del navegador ni de Node)
    function formatoPrecio(n) {
      return '$ ' + String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    }
    function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
    function minus(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
    function ddmm(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7); }

    /* ---------- Promociones ---------- */
    var promos = {};
    (D.promociones || []).forEach(function (p) {
      var desde = p.desde ? new Date(p.desde) : null;
      var hasta = p.hasta ? new Date(p.hasta) : null;
      var cierre = p.cierre ? new Date(p.cierre) : hasta;
      promos[p.id] = {
        datos: p,
        // Sin fecha de cierre no hay vigencia clara: no se muestra.
        vigente: !!hasta && ahora <= hasta && (!desde || ahora >= desde),
        // Todavía no venció (para el build: se renderiza aunque falte para «desde»)
        noVencida: !!hasta && ahora <= hasta,
        cerrada: !!cierre && ahora > cierre,
        entrega: p.entrega || null,
        cierreISO: (p.cierre || p.hasta || '').slice(0, 10)
      };
    });
    function promoDe(prod) { return prod && prod.promo ? promos[prod.promo] || null : null; }
    function productoVisible(prod) {
      var p = promoDe(prod);
      return !prod.promo || !!(p && p.vigente);
    }

    /* ---------- Tartas: sabores, masas y precios ---------- */
    var grupos = {};
    (D.gruposDeMasa || []).forEach(function (g) { grupos[g.id] = g; });
    var tartaPorTamano = {};
    D.productos.forEach(function (p) { if (p.tarta) tartaPorTamano[p.tarta] = p; });

    function saboresDe(prod) {
      if (!prod.tarta) return [];
      return (D.sabores || []).filter(function (s) { return s.tamanos.indexOf(prod.tarta) !== -1; });
    }
    function masasDeSabor(sabor) { return sabor ? grupos[sabor.grupo].masas : []; }
    function saboresDeMasa(m) {
      return (D.sabores || []).filter(function (s) { return grupos[s.grupo].masas.indexOf(m) !== -1; });
    }
    function precioSabor(sabor, prod) {
      var v = sabor && sabor.precios ? sabor.precios[prod.tarta] : null;
      return v != null ? v : null;
    }
    function precioDe(prod, sel) {
      if (sel && sel.cantidad && sel.cantidad.precio != null) return sel.cantidad.precio;
      if (prod.tarta && sel && sel.sabor) return precioSabor(sel.sabor, prod);
      return prod.precio != null ? prod.precio : null;
    }
    // Precio más bajo de una tarta entre sus sabores con precio
    function precioDesde(prod) {
      if (!prod.tarta) return prod.precio != null ? prod.precio : null;
      var ps = saboresDe(prod).map(function (s) { return precioSabor(s, prod); }).filter(function (v) { return v != null; });
      return ps.length ? Math.min.apply(null, ps) : (prod.precio != null ? prod.precio : null);
    }
    function textoPrecio(n, prod) { return formatoPrecio(n) + (prod.porUnidad ? ' c/u' : ''); }
    // «Caja de 3: $ 1.050» (precio por unidad × unidades de la caja)
    function textoCaja(n, prod) {
      return prod.cajaDe && n != null ? 'Caja de ' + prod.cajaDe + ': ' + formatoPrecio(n * prod.cajaDe) : '';
    }

    /* ---------- Mensaje de WhatsApp ---------- */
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
    var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    function fechaLegible(iso) {
      var p = iso.split('-');
      var d = new Date(+p[0], +p[1] - 1, +p[2]);
      return 'el ' + DIAS[d.getDay()] + ' ' + p[2] + '/' + p[1];
    }
    // fechaISO solo llega acá si ya pasó la validación
    function fraseFecha(fechaISO, prod) {
      var promo = promoDe(prod);
      if (promo && promo.entrega) return 'Es para el ' + ddmm(promo.entrega) + '. ¿Les queda cupo?';
      return fechaISO ? '¿Tienen disponibilidad para ' + fechaLegible(fechaISO) + '?' : '¿Qué fechas tienen disponibles?';
    }
    function armarMensaje(prod, sel, fechaISO) {
      var txt = 'Hola, quisiera encargar ' + frasePedido(prod, sel) + '. ' + fraseFecha(fechaISO, prod);
      var preg = preguntaDe(prod, sel);
      return preg ? txt + ' ' + preg : txt;
    }

    /* ---------- Fecha de entrega ---------- */
    function isoLocal(d) {
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
    var minFechaISO = isoLocal(new Date(ahora.getTime() + C.anticipacionHoras * 3600 * 1000));
    var diasEntrega = C.diasEntrega || [1, 2, 3, 4, 5, 6];
    // Devuelve '' si la fecha sirve, o el error para mostrar
    function errorFecha(iso) {
      if (!iso) return '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return 'Revisá la fecha: no la pudimos leer.';
      var p = iso.split('-');
      var d = new Date(+p[0], +p[1] - 1, +p[2]);
      if (iso < minFechaISO) {
        return 'Tomamos pedidos con ' + C.anticipacionHoras + ' h de anticipación. Elegí una fecha a partir del ' + ddmm(minFechaISO) + '.';
      }
      if (diasEntrega.indexOf(d.getDay()) === -1) {
        return 'Ese día no entregamos. Elegí una fecha ' + C.dias + '.';
      }
      return '';
    }

    return {
      waOK: waOK, linkPedido: linkPedido, listaHumana: listaHumana, formatoPrecio: formatoPrecio,
      cap: cap, minus: minus, ddmm: ddmm,
      promos: promos, promoDe: promoDe, productoVisible: productoVisible,
      grupos: grupos, tartaPorTamano: tartaPorTamano, saboresDe: saboresDe, masasDeSabor: masasDeSabor,
      saboresDeMasa: saboresDeMasa, precioSabor: precioSabor, precioDe: precioDe, precioDesde: precioDesde,
      textoPrecio: textoPrecio, textoCaja: textoCaja,
      frasePedido: frasePedido, preguntaDe: preguntaDe, fraseFecha: fraseFecha, armarMensaje: armarMensaje,
      isoLocal: isoLocal, minFechaISO: minFechaISO, errorFecha: errorFecha
    };
  }

  global.FrederikPedido = crear;
})(typeof window !== 'undefined' ? window : globalThis);
