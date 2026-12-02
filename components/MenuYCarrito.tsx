"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  MAX_CANTIDAD, MAX_NOTA, aMinutos, armarMensaje, formatoPesos, hhmm, horaSugerida,
  mensajeError, minutosAhoraMexico, totalCarrito, urlWhatsApp,
} from "@/lib/formato";
import type { Platillo } from "@/lib/tipos";

interface NegocioPedido {
  id: string;
  nombre: string;
  abre: string;
  cierra: string;
  abierto_hoy: boolean;
  whatsapp: string | null;
  aprobado: boolean;
  propio: boolean;
  esAdmin: boolean;
  demo: boolean;
}

interface Vista { mensaje: string; total: number; hora: string; folio?: string }

// Hora inicial: en la demostración, 14:00 como en la v0.1; en un negocio real, 30 min después de ahora.
function horaInicial(n: NegocioPedido): string {
  if (n.demo) {
    const m = aMinutos("14:00");
    return m >= aMinutos(n.abre) && m <= aMinutos(n.cierra) ? "14:00" : hhmm(n.abre);
  }
  return horaSugerida(n.abre, n.cierra, minutosAhoraMexico()) ?? "";
}

export default function MenuYCarrito({
  negocio, platillos, conSesion, children,
}: { negocio: NegocioPedido; platillos: Platillo[]; conSesion: boolean; children: React.ReactNode }) {
  const clave = "foodlocal-carrito-" + negocio.id;
  const [cantidades, setCantidades] = useState<Record<string, number>>({});
  const [hora, setHora] = useState("");
  const [nota, setNota] = useState("");
  const [errores, setErrores] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [vista, setVista] = useState<Vista | null>(null);
  const [errorVista, setErrorVista] = useState("");
  const [copia, setCopia] = useState("");
  const dialogo = useRef<HTMLDialogElement>(null);
  const erroresRef = useRef<HTMLDivElement>(null);

  // Hora inicial y carrito guardado (si la persona tuvo que iniciar sesión).
  useEffect(() => {
    setHora(horaInicial(negocio));
    try {
      const guardado = sessionStorage.getItem(clave);
      if (guardado) {
        const datos = JSON.parse(guardado) as { cantidades: Record<string, number>; nota: string; hora?: string };
        const validos: Record<string, number> = {};
        for (const p of platillos) {
          const c = datos.cantidades?.[p.id];
          if (p.disponible && c && c > 0) validos[p.id] = Math.min(c, MAX_CANTIDAD);
        }
        setCantidades(validos);
        setNota(datos.nota ?? "");
        if (datos.hora) setHora(datos.hora);
        sessionStorage.removeItem(clave);
      }
    } catch {
      /* sin almacenamiento: se arma de nuevo */
    }
  }, [clave, negocio, platillos]);

  const lineas = useMemo(
    () => platillos.filter((p) => (cantidades[p.id] ?? 0) > 0).map((p) => ({ ...p, cantidad: cantidades[p.id] })),
    [platillos, cantidades],
  );
  const total = totalCarrito(lineas);
  const sinTiempoHoy = !negocio.demo && horaSugerida(negocio.abre, negocio.cierra, minutosAhoraMexico()) === null;
  // La demostración no guarda nada: cualquiera la puede probar. Un negocio real exige cuenta de cliente.
  const puedePedir = negocio.aprobado && negocio.abierto_hoy && (negocio.demo || (!negocio.propio && !negocio.esAdmin));
  const necesitaEntrar = !negocio.demo && !conSesion;

  function cambiar(id: string, delta: number) {
    setErrores([]);
    setCantidades((prev) => {
      const nueva = Math.max(0, Math.min(MAX_CANTIDAD, (prev[id] ?? 0) + delta));
      const c = { ...prev };
      if (nueva === 0) delete c[id]; else c[id] = nueva;
      return c;
    });
  }

  function validar(): string[] {
    const e: string[] = [];
    if (lineas.length === 0) e.push("Agrega al menos un platillo.");
    const m = aMinutos(hora);
    if (isNaN(m)) e.push("Elige la hora de recogida.");
    else if (m < aMinutos(negocio.abre) || m > aMinutos(negocio.cierra)) {
      e.push(`El negocio atiende de ${hhmm(negocio.abre)} a ${hhmm(negocio.cierra)}.`);
    } else if (!negocio.demo && m < minutosAhoraMexico()) e.push("Elige una hora de recogida que no haya pasado.");
    if (nota.replace(/\s+/g, " ").trim().length > MAX_NOTA) e.push(`La nota debe tener máximo ${MAX_NOTA} caracteres.`);
    return e;
  }

  function mostrarErrores(e: string[]) {
    setErrores(e);
    if (e.length) setTimeout(() => erroresRef.current?.focus(), 0);
  }

  function abrirDialogo() {
    const d = dialogo.current;
    if (d && !d.open) {
      if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
    }
  }

  function cerrarDialogo() {
    const d = dialogo.current;
    if (d?.open) {
      if (typeof d.close === "function") d.close(); else d.removeAttribute("open");
    }
  }

  // "Enviar pedido por WhatsApp": valida y muestra la vista previa del mensaje.
  function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    const e = validar();
    mostrarErrores(e);
    if (e.length) return;
    if (necesitaEntrar) {
      try {
        sessionStorage.setItem(clave, JSON.stringify({ cantidades, nota, hora }));
      } catch { /* sin almacenamiento */ }
      window.location.href = "/ingresar?siguiente=" + encodeURIComponent("/negocio/" + negocio.id);
      return;
    }
    setErrorVista("");
    setCopia("");
    setVista({ mensaje: armarMensaje({ lineas, hora, nota }), total, hora });
    abrirDialogo();
  }

  // "Abrir WhatsApp". Demostración: solo abre el chat con el texto. Negocio real: primero guarda
  // el pedido en la base (el mensaje recibe su folio) y luego abre el chat.
  async function abrirWhatsApp(ev: React.MouseEvent<HTMLAnchorElement>) {
    if (!vista || negocio.demo || vista.folio) return; // el enlace se abre tal cual
    ev.preventDefault();
    const ventana = window.open("", "_blank");
    setEnviando(true);
    setErrorVista("");
    const { data, error } = await createClient().rpc("crear_pedido", {
      p_negocio: negocio.id,
      p_items: lineas.map((l) => ({ platillo_id: l.id, cantidad: l.cantidad })),
      p_hora: hora,
      p_nota: nota,
    });
    setEnviando(false);
    if (error) {
      ventana?.close();
      setErrorVista(mensajeError(error));
      return;
    }
    const fila = (Array.isArray(data) ? data[0] : data) as { folio: string; total: number };
    const mensaje = armarMensaje({ lineas, hora, nota, folio: fila.folio });
    const url = urlWhatsApp(negocio.whatsapp, mensaje);
    if (ventana) ventana.location.href = url; else window.location.href = url;
    setVista({ mensaje, total: Number(fila.total), hora, folio: fila.folio });
    setCantidades({});
    setNota("");
  }

  function copiar() {
    if (!vista) return;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(vista.mensaje).then(
        () => setCopia("Mensaje copiado."),
        () => setCopia("No se pudo copiar. Selecciona el texto y cópialo a mano."),
      );
    } else {
      setCopia("Tu navegador no permite copiar aquí. Selecciona el texto y cópialo a mano.");
    }
  }

  return (
    <div className="menu-layout">
      <div>
        {children}
        <h2>Menú del día</h2>
        {platillos.length === 0 && <p className="vacio">Este negocio aún no publica platillos.</p>}
        <ul className="platillos">
          {platillos.map((p) => (
            <li key={p.id} className={"platillo" + (p.disponible ? "" : " agotado")}>
              <div className="platillo-cab">
                <h3>{p.nombre}</h3>
                <span className="precio">{formatoPesos(p.precio)}</span>
              </div>
              {p.descripcion && <p>{p.descripcion}</p>}
              <div className="platillo-pie">
                <span className={"chip " + (p.disponible ? "chip-ok" : "chip-no")}>{p.disponible ? "Disponible" : "Agotado"}</span>
                <button
                  type="button"
                  className="boton boton-principal"
                  disabled={!p.disponible || !puedePedir || (cantidades[p.id] ?? 0) >= MAX_CANTIDAD}
                  onClick={() => cambiar(p.id, 1)}
                  aria-label={p.disponible ? `Agregar ${p.nombre} al pedido` : `${p.nombre} está agotado`}
                >
                  Agregar
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <aside className="carrito">
        <form className="tarjeta" onSubmit={enviar} noValidate>
          <h2 style={{ marginTop: 0 }}>Tu pedido</h2>
          {!negocio.abierto_hoy && <p className="aviso aviso-alerta">El negocio avisó que hoy no abre. Puedes ver el menú, pero no pedir.</p>}
          {negocio.propio && !negocio.demo && <p className="aviso aviso-info">Este es tu negocio. Los pedidos se hacen desde la cuenta de un cliente.</p>}
          {negocio.esAdmin && !negocio.demo && (
            <p className="aviso aviso-info">Las cuentas de administrador no hacen pedidos. <Link href={`/admin/negocios/${negocio.id}`}>Administrar este negocio</Link></p>
          )}
          {puedePedir && sinTiempoHoy && <p className="aviso aviso-alerta">Por hoy ya no da tiempo de recoger en el horario del negocio.</p>}
          {lineas.length === 0 && <p className="vacio">Aún no agregas platillos.</p>}
          <ul className="lineas">
            {lineas.map((l) => (
              <li key={l.id} className="linea">
                <span className="linea-nombre">{l.nombre}</span>
                <span className="linea-ctrl">
                  <button type="button" className="boton boton-mini" onClick={() => cambiar(l.id, -1)} aria-label={`Quitar una unidad de ${l.nombre}`}>−</button>
                  <span className="linea-cant">{l.cantidad}</span>
                  <button type="button" className="boton boton-mini" onClick={() => cambiar(l.id, 1)} disabled={l.cantidad >= MAX_CANTIDAD} aria-label={`Agregar una unidad de ${l.nombre}`}>+</button>
                </span>
                <span className="linea-importe">{formatoPesos(l.precio * l.cantidad)}</span>
              </li>
            ))}
          </ul>
          <p className="total"><span>Total</span> <strong aria-live="polite">{formatoPesos(total)}</strong></p>
          <div className="campo">
            <label htmlFor="hora">Hora de recogida en el local</label>
            <input id="hora" type="time" value={hora} min={hhmm(negocio.abre)} max={hhmm(negocio.cierra)} onChange={(e) => { setHora(e.target.value); setErrores([]); }} />
            <p className="ayuda">Horario del negocio: {hhmm(negocio.abre)} a {hhmm(negocio.cierra)}.</p>
          </div>
          <div className="campo">
            <label htmlFor="nota">Nota para la cocina (opcional)</label>
            <textarea id="nota" rows={2} value={nota} maxLength={MAX_NOTA * 2} placeholder="Ej. sin cebolla, por favor" onChange={(e) => setNota(e.target.value)} />
            <p className="ayuda">{nota.length} de {MAX_NOTA}</p>
          </div>
          {errores.length > 0 && (
            <div ref={erroresRef} className="aviso aviso-error" role="alert" tabIndex={-1}><ul style={{ margin: 0, paddingLeft: "1.1rem" }}>{errores.map((e) => <li key={e}>{e}</li>)}</ul></div>
          )}
          <button type="submit" className="boton boton-principal boton-ancho" disabled={!puedePedir}>
            {necesitaEntrar ? "Entrar para enviar el pedido" : "Enviar pedido por WhatsApp"}
          </button>
          <p className="ayuda">
            {negocio.demo
              ? "El pago se hace directamente con el negocio al recoger. FoodLocal no guarda tu pedido ni tus datos."
              : "El pago se hace directamente con el negocio al recoger. Tu pedido queda guardado con un folio en Mis pedidos."}
          </p>
        </form>

        <details className="tarjeta">
          <summary>¿Cómo funciona?</summary>
          <ol className="pasos">
            <li>Eliges un negocio y agregas tus platillos.</li>
            <li>Revisas cómo quedará el mensaje antes de enviarlo.</li>
            <li>Al tocar «Abrir WhatsApp» se abre el chat con el pedido ya redactado{negocio.demo ? "" : "; el pedido queda guardado con su folio"}.</li>
            <li>Pasas a recogerlo a la hora que elegiste y pagas en el local.</li>
          </ol>
          {negocio.demo && <p className="ayuda">Este negocio es de demostración: sirve para probar el recorrido sin cuenta y no guarda pedidos.</p>}
        </details>
      </aside>

      <dialog ref={dialogo} aria-labelledby="titulo-vista" onClose={() => { setVista(null); setErrorVista(""); }}>
        {vista && (
          <>
            <h2 id="titulo-vista" style={{ marginTop: 0 }}>{vista.folio ? "Pedido enviado" : "Vista previa del mensaje"}</h2>
            <p>
              {vista.folio
                ? <>Tu pedido quedó guardado con el folio <span className="folio">{vista.folio}</span>. Puedes verlo en Mis pedidos.</>
                : "Así llegará tu pedido al WhatsApp del negocio."}
            </p>
            <pre className="burbuja" tabIndex={0}>{vista.mensaje}</pre>
            {!negocio.whatsapp && (
              <p className="ayuda">
                {negocio.demo
                  ? "En esta versión de demostración no hay un número publicado: WhatsApp te pedirá elegir el contacto."
                  : "Este negocio no tiene un número publicado: WhatsApp te pedirá elegir el contacto."}
              </p>
            )}
            {errorVista && <p className="aviso aviso-error" role="alert">{errorVista}</p>}
            <div className="acciones acciones-columna">
              <a href={urlWhatsApp(negocio.whatsapp, vista.mensaje)} target="_blank" rel="noopener noreferrer" className="boton boton-wa" onClick={abrirWhatsApp} aria-disabled={enviando}>
                {enviando ? "Guardando pedido…" : "Abrir WhatsApp"}
              </a>
              <button type="button" className="boton boton-sec" onClick={copiar}>Copiar mensaje</button>
              {vista.folio
                ? <Link href="/mis-pedidos" className="boton boton-sec">Ver mis pedidos</Link>
                : <button type="button" className="boton boton-sec" onClick={cerrarDialogo} disabled={enviando}>Modificar pedido</button>}
            </div>
            {copia && <p className="ayuda" role="status">{copia}</p>}
          </>
        )}
      </dialog>
    </div>
  );
}
