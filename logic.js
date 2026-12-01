// =====================================================================
// FoodLocal · PMV v0.2 · LÓGICA (funciones puras, sin DOM)
// La usan la página del cliente (app.js), la página del equipo
// (publicar.js) y las pruebas automáticas (pruebas.js).
// =====================================================================
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) {
    module.exports = fabrica();
  } else {
    raiz.FoodLocalLogic = fabrica();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var MAX_NOTA = 140;
  var MAX_CANTIDAD = 10;
  // Sin 0, O, 1, I ni L para que el folio no se confunda al dictarlo.
  var ALFABETO_FOLIO = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

  // 55 -> "$55"; 12.5 -> "$12.50"
  function formatoPesos(n) {
    var centavos = Math.round(n * 100);
    var texto = centavos % 100 === 0 ? String(centavos / 100) : (centavos / 100).toFixed(2);
    return "$" + texto;
  }

  // "14:30" -> 870; texto inválido -> NaN
  function aMinutos(hhmm) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || "").trim());
    if (!m) return NaN;
    var h = Number(m[1]);
    var mi = Number(m[2]);
    if (h > 23 || mi > 59) return NaN;
    return h * 60 + mi;
  }

  function dosDigitos(n) { return String(n).padStart(2, "0"); }

  // Fecha local AAAA-MM-DD y hora local HH:MM
  function fechaISO(d) {
    return d.getFullYear() + "-" + dosDigitos(d.getMonth() + 1) + "-" + dosDigitos(d.getDate());
  }
  function horaHHMM(d) {
    return dosDigitos(d.getHours()) + ":" + dosDigitos(d.getMinutes());
  }

  // Suma en centavos para evitar errores de redondeo con decimales.
  function totalPedido(lineas) {
    var centavos = 0;
    for (var i = 0; i < lineas.length; i++) {
      centavos += Math.round(lineas[i].precio * 100) * lineas[i].cantidad;
    }
    return centavos / 100;
  }

  // Quita saltos de línea y espacios repetidos y recorta al máximo permitido.
  function limpiarNota(nota) {
    return String(nota || "").replace(/\s+/g, " ").trim().slice(0, MAX_NOTA);
  }

  // Devuelve { ok, errores: [texto, ...] }
  function validarPedido(datos) {
    var errores = [];
    if (datos.abierto === false) {
      errores.push("El negocio no abre hoy. Intenta otro día.");
    }
    var lineas = datos.lineas || [];
    if (lineas.length === 0) {
      errores.push("Agrega al menos un platillo.");
    }
    var agotados = [];
    for (var i = 0; i < lineas.length; i++) {
      var l = lineas[i];
      if (l.disponible === false) agotados.push(l.nombre);
      if (!Number.isInteger(l.cantidad) || l.cantidad < 1 || l.cantidad > MAX_CANTIDAD) {
        errores.push("La cantidad de «" + l.nombre + "» debe ser de 1 a " + MAX_CANTIDAD + ".");
      }
    }
    if (agotados.length > 0) {
      errores.push("Hay platillos agotados en tu pedido: " + agotados.join(", ") + ".");
    }
    var minutos = aMinutos(datos.hora);
    if (isNaN(minutos)) {
      errores.push("Elige la hora de recogida.");
    } else if (datos.horario) {
      var abre = aMinutos(datos.horario.abre);
      var cierra = aMinutos(datos.horario.cierra);
      if (!isNaN(abre) && !isNaN(cierra) && (minutos < abre || minutos > cierra)) {
        errores.push("El negocio atiende de " + datos.horario.abre + " a " + datos.horario.cierra + ".");
      }
    }
    if (String(datos.nota || "").replace(/\s+/g, " ").trim().length > MAX_NOTA) {
      errores.push("La nota debe tener máximo " + MAX_NOTA + " caracteres.");
    }
    return { ok: errores.length === 0, errores: errores };
  }

  // Folio corto del pedido: FL-N01-7K2Q. No se guarda en ningún lado;
  // sirve para que el negocio cuente los pedidos que llegaron por el enlace.
  function generarFolio(codigo, aleatorio) {
    var azar = aleatorio || Math.random;
    var cola = "";
    for (var i = 0; i < 4; i++) {
      cola += ALFABETO_FOLIO.charAt(Math.floor(azar() * ALFABETO_FOLIO.length) % ALFABETO_FOLIO.length);
    }
    return "FL-" + String(codigo || "X").toUpperCase() + "-" + cola;
  }

  // Texto exacto que llega por WhatsApp (mismo formato que el prototipo, pantalla 5).
  // En v0.2 se agrega la línea del folio antes de despedirse.
  function armarMensaje(datos) {
    var lineas = datos.lineas;
    var filas = lineas.map(function (l) {
      return "• " + l.cantidad + "x " + l.nombre + " (" + formatoPesos(l.precio * l.cantidad) + ")";
    });
    var partes = ["¡Hola! Pedido desde FoodLocal:"]
      .concat(filas)
      .concat(["Total: " + formatoPesos(totalPedido(lineas)), "Recoger a las " + datos.hora]);
    var nota = limpiarNota(datos.nota);
    if (nota) partes.push("Nota: " + nota);
    if (datos.folio) partes.push("Folio: " + datos.folio);
    partes.push("¡Gracias!");
    return partes.join("\n");
  }

  // Enlace que abre WhatsApp con el mensaje escrito. Sin número válido, la persona elige el contacto.
  function urlWhatsApp(numero, mensaje) {
    var digitos = String(numero || "").replace(/\D/g, "");
    var base = digitos.length >= 10 && digitos.length <= 15 ? "https://wa.me/" + digitos : "https://wa.me/";
    return base + "?text=" + encodeURIComponent(mensaje);
  }

  // ¿La oferta es de hoy? Regla del modelo: si no se actualizó en el día, se muestra "sin confirmar".
  function estadoOferta(fechaOferta, horaActualizado, ahora) {
    var hoy = fechaISO(ahora || new Date());
    if (fechaOferta === hoy) {
      return { estado: "hoy", texto: "Oferta actualizada hoy a las " + horaActualizado };
    }
    return { estado: "sin-confirmar", texto: "Sin confirmar: la oferta no se ha actualizado hoy" };
  }

  // Estado que se muestra en la tarjeta del negocio (demo, cerrado, hoy o sin confirmar).
  function estadoNegocio(negocio, ahora) {
    if (negocio.demo) return { estado: "demo", texto: "Oferta de demostración" };
    if (negocio.abierto === false && negocio.fecha === fechaISO(ahora || new Date())) {
      return { estado: "cerrado", texto: "Hoy no abre" };
    }
    return estadoOferta(negocio.fecha, negocio.actualizado, ahora);
  }

  // Busca un negocio por código (N01, n01, etc.). Devuelve null si no existe.
  function buscarNegocio(negocios, codigo) {
    var c = String(codigo || "").trim().toUpperCase();
    if (!c) return null;
    for (var i = 0; i < (negocios || []).length; i++) {
      if (String(negocios[i].codigo).toUpperCase() === c) return negocios[i];
    }
    return null;
  }

  // "Agua de Jamaica" -> "agua-de-jamaica"
  function slug(texto) {
    return String(texto || "")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }

  // Lee el mensaje que el negocio manda por WhatsApp, una línea por platillo:
  //   "Mole rojo 55", "- Pozole $60", "Tamales 35 agotado", "igual que ayer".
  // Si falta el precio usa el de la oferta anterior. Conserva las descripciones anteriores.
  // Devuelve { igualQueAyer, platillos, avisos }. El equipo revisa el resultado antes de publicar.
  function leerMensajeNegocio(texto, anteriores) {
    var previos = {};
    (anteriores || []).forEach(function (p) { previos[slug(p.nombre)] = p; });
    var limpio = String(texto || "").trim();
    if (/igual\s+que\s+ayer/i.test(limpio)) {
      return {
        igualQueAyer: true,
        platillos: (anteriores || []).map(function (p) { return Object.assign({}, p); }),
        avisos: []
      };
    }
    var platillos = [];
    var avisos = [];
    limpio.split(/\r?\n/).forEach(function (linea) {
      var l = linea.replace(/^[\s\-•*·]+/, "").trim();
      if (!l) return;
      var agotado = /agotad[oa]s?|ya no hay|no hay/i.test(l);
      l = l.replace(/\(?\s*(agotad[oa]s?|ya no hay|no hay)\s*\)?/ig, " ");
      var precio = null;
      var m = /\$?\s*(\d+(?:[.,]\d{1,2})?)\s*(?:pesos|mxn)?\s*$/i.exec(l.trim());
      if (m) {
        precio = Number(m[1].replace(",", "."));
        l = l.trim().slice(0, l.trim().length - m[0].length);
      }
      var nombre = l.replace(/[\s:\-=$.,]+$/g, "").replace(/\s+/g, " ").trim();
      if (!nombre) return;
      var previo = previos[slug(nombre)];
      if (precio === null && previo) precio = previo.precio;
      if (precio === null) {
        avisos.push("Falta el precio de «" + nombre + "»: escríbelo antes de publicar.");
      }
      platillos.push({
        id: slug(nombre),
        nombre: previo ? previo.nombre : nombre,
        precio: precio === null ? 0 : precio,
        descripcion: previo ? previo.descripcion : "",
        disponible: !agotado
      });
    });
    if (platillos.length === 0) avisos.push("No se encontró ningún platillo en el mensaje.");
    return { igualQueAyer: false, platillos: platillos, avisos: avisos };
  }

  // Revisa la oferta de un negocio antes de publicarla. Devuelve { ok, errores }.
  function validarOferta(negocio) {
    var errores = [];
    if (!/^N\d{2}$|^DEMO\d*$/i.test(String(negocio.codigo || ""))) {
      errores.push("El código del negocio debe ser N01, N02, etc.");
    }
    if (!String(negocio.nombre || "").trim()) errores.push("Falta el nombre del negocio.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(negocio.fecha || ""))) errores.push("La fecha debe ser AAAA-MM-DD.");
    if (isNaN(aMinutos(negocio.actualizado))) errores.push("La hora de actualización debe ser HH:MM.");
    var h = negocio.horario || {};
    if (isNaN(aMinutos(h.abre)) || isNaN(aMinutos(h.cierra)) || aMinutos(h.abre) >= aMinutos(h.cierra)) {
      errores.push("El horario debe tener hora de apertura menor que la de cierre.");
    }
    var digitos = String(negocio.whatsapp || "").replace(/\D/g, "");
    if (digitos && (digitos.length < 10 || digitos.length > 15)) {
      errores.push("El WhatsApp debe tener de 10 a 15 dígitos (o quedar vacío).");
    }
    var platillos = negocio.platillos || [];
    if (negocio.abierto !== false && platillos.length === 0) errores.push("Agrega al menos un platillo.");
    var vistos = {};
    platillos.forEach(function (p, i) {
      var n = String(p.nombre || "").trim();
      if (!n) errores.push("El platillo " + (i + 1) + " no tiene nombre.");
      if (typeof p.precio !== "number" || !isFinite(p.precio) || p.precio <= 0) {
        errores.push("El precio de «" + (n || "platillo " + (i + 1)) + "» debe ser mayor que 0.");
      }
      var id = slug(n);
      if (id && vistos[id]) errores.push("«" + n + "» está repetido.");
      vistos[id] = true;
    });
    return { ok: errores.length === 0, errores: errores };
  }

  // Texto completo de menu.js listo para pegar en GitHub.
  function serializarMenu(datos) {
    return [
      "// =====================================================================",
      "// FoodLocal · PMV " + datos.version + " · OFERTA DEL DÍA (un bloque por negocio)",
      "// Este es el ÚNICO archivo que el equipo edita cada mañana.",
      "// Se genera con la página publicar.html; ver README.md.",
      "// precio: número sin $ · disponible: false = Agotado · abierto: false = hoy no abre",
      "// demo: true = datos de demostración · whatsapp: solo con autorización del negocio",
      "// =====================================================================",
      "window.FOODLOCAL = " + JSON.stringify(datos, null, 2) + ";",
      ""
    ].join("\n");
  }

  // Minutos completos (redondeados hacia arriba) entre dos marcas de tiempo en ms.
  function minutosEntre(inicioMs, finMs) {
    var dif = finMs - inicioMs;
    if (!(dif > 0)) return 0;
    return Math.ceil(dif / 60000);
  }

  // Fila de la bitácora del experimento (Apéndice F del mes 2) en formato CSV.
  // Uso = día elegible, mensaje antes de las 12:00 y sin que el equipo lo pidiera.
  // Pedidos por el enlace, incidente y observaciones se completan al cierre de la jornada.
  function filaBitacora(r) {
    var elegible = r.abierto !== false;
    var antes12 = aMinutos(r.horaMensaje) < aMinutos("12:00");
    var uso = elegible && antes12 && !r.pedidoPorEquipo;
    var celdas = [
      r.codigo, r.dia || "", r.fecha,
      elegible ? "Sí" : "No",
      uso ? "Sí" : "No",
      r.pedidoPorEquipo ? "Sí" : "No",
      String(r.minutos), "", "", r.observaciones || ""
    ];
    return celdas.map(function (c) {
      var t = String(c);
      return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
    }).join(",");
  }

  var ENCABEZADO_BITACORA = "Negocio,Dia,Fecha,Elegible,Uso_antes_12,Con_ayuda,Min_equipo,Pedidos_enlace,Incidente,Observaciones";

  return {
    filaBitacora: filaBitacora,
    ENCABEZADO_BITACORA: ENCABEZADO_BITACORA,
    MAX_NOTA: MAX_NOTA,
    MAX_CANTIDAD: MAX_CANTIDAD,
    formatoPesos: formatoPesos,
    aMinutos: aMinutos,
    fechaISO: fechaISO,
    horaHHMM: horaHHMM,
    totalPedido: totalPedido,
    limpiarNota: limpiarNota,
    validarPedido: validarPedido,
    generarFolio: generarFolio,
    armarMensaje: armarMensaje,
    urlWhatsApp: urlWhatsApp,
    estadoOferta: estadoOferta,
    estadoNegocio: estadoNegocio,
    buscarNegocio: buscarNegocio,
    slug: slug,
    leerMensajeNegocio: leerMensajeNegocio,
    validarOferta: validarOferta,
    serializarMenu: serializarMenu,
    minutosEntre: minutosEntre
  };
});
