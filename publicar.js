// =====================================================================
// FoodLocal · PMV v0.2 · PÁGINA DEL EQUIPO (publicar la oferta)
// Lee menu.js, deja editar la oferta de un negocio y genera el texto
// completo de menu.js para pegarlo en GitHub. No guarda nada.
// =====================================================================
(function () {
  "use strict";

  var L = window.FoodLocalLogic;
  var todo = window.FOODLOCAL;
  var $ = function (id) { return document.getElementById(id); };
  var inicio = Date.now();
  var reloj = null;
  var actual = null; // copia editable del negocio elegido

  function crear(etiqueta, clase, texto) {
    var el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  function copiaProfunda(o) { return JSON.parse(JSON.stringify(o)); }

  // ---------- cronómetro ----------
  function pintarReloj() {
    var s = Math.max(0, Math.floor((Date.now() - inicio) / 1000));
    $("cronometro").textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  }
  function arrancarReloj() {
    inicio = Date.now();
    if (reloj) clearInterval(reloj);
    reloj = setInterval(pintarReloj, 1000);
    pintarReloj();
  }

  // ---------- editor de platillos ----------
  function filaPlatillo(p) {
    var caja = crear("div", "editor-platillo");
    var fila = crear("div", "fila-campos");
    var c1 = crear("div", "campo");
    var l1 = crear("label", "", "Nombre");
    var nombre = crear("input");
    nombre.type = "text"; nombre.value = p.nombre || ""; nombre.setAttribute("data-campo", "nombre");
    l1.appendChild(nombre); c1.appendChild(l1);
    var c2 = crear("div", "campo");
    var l2 = crear("label", "", "Precio ($)");
    var precio = crear("input");
    precio.type = "number"; precio.min = "0"; precio.step = "0.5"; precio.inputMode = "decimal";
    precio.value = p.precio ? String(p.precio) : ""; precio.setAttribute("data-campo", "precio");
    l2.appendChild(precio); c2.appendChild(l2);
    fila.appendChild(c1); fila.appendChild(c2);
    caja.appendChild(fila);
    var c3 = crear("div", "campo");
    var l3 = crear("label", "", "Descripción (opcional)");
    var desc = crear("input");
    desc.type = "text"; desc.value = p.descripcion || ""; desc.setAttribute("data-campo", "descripcion");
    l3.appendChild(desc); c3.appendChild(l3);
    caja.appendChild(c3);
    var pie = crear("div", "platillo-pie");
    var lc = crear("label", "casilla");
    var disp = crear("input");
    disp.type = "checkbox"; disp.checked = p.disponible !== false; disp.setAttribute("data-campo", "disponible");
    lc.appendChild(disp); lc.appendChild(document.createTextNode(" Disponible"));
    var quitar = crear("button", "boton boton-sec", "Quitar");
    quitar.type = "button";
    quitar.addEventListener("click", function () { caja.remove(); });
    pie.appendChild(lc); pie.appendChild(quitar);
    caja.appendChild(pie);
    return caja;
  }

  function pintarPlatillos(lista) {
    var cont = $("platillos");
    cont.textContent = "";
    lista.forEach(function (p) { cont.appendChild(filaPlatillo(p)); });
  }

  function leerPlatillos() {
    var cajas = $("platillos").querySelectorAll(".editor-platillo");
    var lista = [];
    Array.prototype.forEach.call(cajas, function (caja) {
      var v = function (c) { return caja.querySelector('[data-campo="' + c + '"]'); };
      var nombre = v("nombre").value.replace(/\s+/g, " ").trim();
      var precioTxt = v("precio").value.trim();
      lista.push({
        id: L.slug(nombre),
        nombre: nombre,
        precio: precioTxt === "" ? NaN : Number(precioTxt),
        descripcion: v("descripcion").value.replace(/\s+/g, " ").trim(),
        disponible: v("disponible").checked
      });
    });
    return lista;
  }

  // ---------- negocio ----------
  function cargarNegocio(codigo) {
    actual = copiaProfunda(L.buscarNegocio(todo.negocios, codigo));
    var ahora = new Date();
    $("fecha").value = L.fechaISO(ahora);
    $("actualizado").value = L.horaHHMM(ahora);
    $("nombre").value = actual.nombre || "";
    $("giro").value = actual.giro || "";
    $("direccion").value = actual.direccion || "";
    $("abre").value = actual.horario.abre;
    $("cierra").value = actual.horario.cierra;
    $("dias").value = actual.horario.dias || "";
    $("whatsapp").value = actual.whatsapp || "";
    $("demo").checked = !!actual.demo;
    $("abierto").checked = actual.abierto !== false;
    $("mensaje").value = "";
    $("hora-mensaje").value = "";
    $("pedido-equipo").checked = false;
    $("avisos-lectura").hidden = true;
    $("resultado").hidden = true;
    pintarPlatillos(actual.platillos || []);
    arrancarReloj();
  }

  function leerMensaje() {
    var r = L.leerMensajeNegocio($("mensaje").value, actual.platillos);
    var avisos = $("avisos-lectura");
    if (r.igualQueAyer) {
      avisos.textContent = "«Igual que ayer»: se conserva la oferta anterior. Solo revisa precios y disponibilidad.";
    } else if (r.avisos.length) {
      avisos.textContent = r.avisos.join(" ");
    } else {
      avisos.textContent = "Se leyeron " + r.platillos.length + " platillos. Revisa nombres, precios y disponibilidad antes de generar.";
    }
    avisos.hidden = false;
    if (r.platillos.length) pintarPlatillos(r.platillos);
    if (!$("hora-mensaje").value) $("hora-mensaje").value = L.horaHHMM(new Date());
  }

  function mostrarErrores(errores) {
    var cont = $("errores");
    cont.textContent = "";
    var ul = crear("ul");
    errores.forEach(function (e) { ul.appendChild(crear("li", "", e)); });
    cont.appendChild(ul);
    cont.hidden = false;
    cont.focus();
  }

  // Enlace para editar menu.js en el repositorio que publica este sitio.
  function enlaceGitHub() {
    return "https://github.com/PerezMigue1/foodlocal-pmv/edit/main/menu.js";
  }

  function generar(evento) {
    evento.preventDefault();
    var negocio = Object.assign({}, actual, {
      nombre: $("nombre").value.trim(),
      giro: $("giro").value.trim(),
      direccion: $("direccion").value.trim(),
      horario: { abre: $("abre").value, cierra: $("cierra").value, dias: $("dias").value.trim() },
      whatsapp: $("whatsapp").value.replace(/\D/g, ""),
      demo: $("demo").checked,
      abierto: $("abierto").checked,
      fecha: $("fecha").value,
      actualizado: $("actualizado").value,
      platillos: leerPlatillos()
    });
    var v = L.validarOferta(negocio);
    if (!v.ok) { mostrarErrores(v.errores); return; }
    $("errores").hidden = true;

    var nuevo = copiaProfunda(todo);
    nuevo.negocios = nuevo.negocios.map(function (n) { return n.codigo === negocio.codigo ? negocio : n; });
    var minutos = L.minutosEntre(inicio, Date.now());
    if (reloj) { clearInterval(reloj); reloj = null; }

    $("salida").value = L.serializarMenu(nuevo);
    $("fila").value = L.ENCABEZADO_BITACORA + "\n" + L.filaBitacora({
      codigo: negocio.codigo,
      dia: $("dia").value,
      fecha: negocio.fecha,
      abierto: negocio.abierto,
      horaMensaje: $("hora-mensaje").value,
      pedidoPorEquipo: $("pedido-equipo").checked,
      minutos: minutos
    });
    $("minutos").textContent = "Tiempo de esta publicación: " + minutos + " min" +
      (minutos <= 10 ? " (dentro del umbral de 10 min)." : " (arriba del umbral de 10 min; anótalo en observaciones).");
    $("enlace-github").href = enlaceGitHub();
    $("enlace-negocio").href = "./?n=" + encodeURIComponent(negocio.codigo);
    $("estado-copia").textContent = "";
    $("resultado").hidden = false;
    $("resultado").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function copiarDe(id, texto) {
    var aviso = $("estado-copia");
    var area = $(id);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(area.value).then(
        function () { aviso.textContent = texto; },
        function () { area.select(); aviso.textContent = "Selecciona el texto y cópialo a mano."; }
      );
    } else {
      area.select();
      aviso.textContent = "Selecciona el texto y cópialo a mano.";
    }
  }

  function iniciar() {
    if (!L || !todo || !Array.isArray(todo.negocios) || todo.negocios.length === 0) {
      $("error-carga").hidden = false;
      $("formulario").hidden = true;
      return;
    }
    $("version").textContent = "Versión " + todo.version;
    var sel = $("sel-negocio");
    todo.negocios.forEach(function (n) {
      var o = crear("option", "", n.codigo + " · " + n.nombre);
      o.value = n.codigo;
      sel.appendChild(o);
    });
    var pedido = new URLSearchParams(window.location.search).get("n");
    if (pedido && L.buscarNegocio(todo.negocios, pedido)) sel.value = L.buscarNegocio(todo.negocios, pedido).codigo;
    sel.addEventListener("change", function () { cargarNegocio(sel.value); });
    $("btn-reiniciar").addEventListener("click", arrancarReloj);
    $("btn-leer").addEventListener("click", leerMensaje);
    $("btn-agregar").addEventListener("click", function () {
      $("platillos").appendChild(filaPlatillo({ nombre: "", precio: 0, descripcion: "", disponible: true }));
    });
    $("formulario").addEventListener("submit", generar);
    $("btn-copiar").addEventListener("click", function () { copiarDe("salida", "menu.js copiado. Pégalo en GitHub."); });
    $("btn-copiar-fila").addEventListener("click", function () { copiarDe("fila", "Fila copiada. Pégala en la bitácora."); });
    cargarNegocio(sel.value);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
