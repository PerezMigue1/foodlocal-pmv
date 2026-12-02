"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  MAX_CANTIDAD, MAX_NOTA, aMinutos, armarMensaje, enlaceWhatsApp, formatoPesos, hhmm, horaSugerida,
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
}

interface Confirmacion { folio: string; total: number; hora: string }
interface Vista { mensaje: string; total: number; hora: string; folio?: string }

export default function MenuYCarrito({
  negocio, platillos, conSesion, children,
}: { negocio: NegocioPedido; platillos: Platillo[]; conSesion: boolean; children: React.ReactNode }) {
  const clave = "foodlocal-carrito-" + negocio.id;
  const [cantidades, setCantidades] = useState<Record<string, number>>({});
  const [hora, setHora] = useState("");
  const [nota, setNota] = useState("");
  const [errores, setErrores] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState<Confirmacion | null>(null);
  const [vista, setVista] = useState<Vista | null>(null);
  const [errorVista, setErrorVista] = useState("");
  const [copia, setCopia] = useState("");
  const dialogo = useRef<HTMLDialogElement>(null);

  // Hora sugerida y carrito guardado (si la persona tuvo que iniciar sesión).
  useEffect(() => {
    setHora(horaSugerida(negocio.abre, negocio.cierra, minutosAhoraMexico()) ?? "");
    try {
      const guardado = sessionStorage.getItem(clave);
      if (guardado) {
        const datos = JSON.parse(guardado) as { cantidades: Record<string, number>; nota: string };
        const validos: Record<string, number> = {};
        for (const p of platillos) {
          const c = datos.cantidades?.[p.id];
          if (p.disponible && c && c > 0) validos[p.id] = Math.min(c, MAX_CANTIDAD);
        }
        setCantidades(validos);
        setNota(datos.nota ?? "");
        sessionStorage.removeItem(clave);
      }
    } catch {
      /* sin almacenamiento: se arma de nuevo */
    }
  }, [clave, negocio.abre, negocio.cierra, platillos]);

  const lineas = useMemo(
    () => platillos.filter((p) => (cantidades[p.id] ?? 0) > 0).map((p) => ({ ...p, cantidad: cantidades[p.id] })),
    [platillos, cantidades],
  );
  const total = totalCarrito(lineas);
  const sinTiempoHoy = horaSugerida(negocio.abre, negocio.cierra, minutosAhoraMexico()) === null;
  const puedePedir = negocio.aprobado && negocio.abierto_hoy && !negocio.propio && !negocio.esAdmin;

  function cambiar(id: string, delta: number) {
    setErrores([]);
    setCantidades((prev) => {
      const nueva = Math.max(0, Math.min(MAX_CANTIDAD, (prev[id] ?? 0) + delta));
      const copia = { ...prev };
      if (nueva === 0) delete copia[id]; else copia[id] = nueva;
      return copia;
    });
  }

  function validar(): string[] {
    const e: string[] = [];
    if (lineas.length === 0) e.push("Agrega al menos un platillo.");
    const m = aMinutos(hora);
    if (isNaN(m)) e.push("Elige la hora de recogida.");
    else if (m < aMinutos(negocio.abre) || m > aMinutos(negocio.cierra)) {
      e.push(`El negocio atiende de ${hhmm(negocio.abre)} a ${hhmm(negocio.cierra)}.`);
    } else if (m < minutosAhoraMexico()) e.push("Elige una hora de recogida que no haya pasado.");
    if (nota.trim().length > MAX_NOTA) e.push(`La nota debe tener máximo ${MAX_NOTA} caracteres.`);
    return e;
  }

  function guardarYEntrar() {
    try {
      sessionStorage.setItem(clave, JSON.stringify({ cantidades, nota }));
    } catch { /* sin almacenamiento */ }
    window.location.href = "/ingresar?siguiente=" + encodeURIComponent("/negocio/" + negocio.id);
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

  // Paso 1: vista previa del mensaje (todavía no se guarda nada).
  function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    const e = validar();
    setErrores(e);
    if (e.length) return;
    setErrorVista("");
    setCopia("");
    setVista({ mensaje: armarMensaje({ lineas, hora, nota }), total, hora });
    abrirDialogo();
  }

  // Paso 2: confirmar. El pedido se guarda en la base y el mensaje recibe su folio.
  async function confirmar() {
    setEnviando(true);
    setErrorVista("");
    const supabase = createClient();
    const { data, error } = await supabase.rpc("crear_pedido", {
      p_negocio: negocio.id,
      p_items: lineas.map((l) => ({ platillo_id: l.id, cantidad: l.cantidad })),
      p_hora: hora,
      p_nota: nota,
    });
    setEnviando(false);
    if (error) {
      setErrorVista(mensajeError(error));
      return;
    }
    const fila = (Array.isArray(data) ? data[0] : data) as { folio: string; total: number };
    setVista({ mensaje: armarMensaje({ lineas, hora, nota, folio: fila.folio }), total: Number(fila.total), hora, folio: fila.folio });
    setCantidades({});
    setNota("");
  }

  // Al cerrar la ventana: si ya se confirmó, queda el aviso de pedido enviado.
  function alCerrar() {
    if (vista?.folio) setListo({ folio: vista.folio, total: vista.total, hora: vista.hora });
    setVista(null);
    setErrorVista("");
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

  const wa = listo
    ? enlaceWhatsApp(negocio.whatsapp, `Hola, hice el pedido ${listo.folio} en FoodLocal para recoger a las ${listo.hora}.`)
    : null;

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
        {listo ? (
          <section className="tarjeta" aria-live="polite">
            <h2>Pedido enviado</h2>
            <p className="aviso aviso-ok">
              Tu pedido <span className="folio">{listo.folio}</span> llegó a {negocio.nombre}. Total {formatoPesos(listo.total)}, recoger a las {listo.hora}. Pagas en el local.
            </p>
            <p className="ayuda">Puedes ver cómo avanza en Mis pedidos.</p>
            <div className="acciones">
              <Link href="/mis-pedidos" className="boton boton-principal">Ver mis pedidos</Link>
              {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="boton boton-wa">Avisar por WhatsApp</a>}
              <button type="button" className="boton boton-sec" onClick={() => setListo(null)}>Hacer otro pedido</button>
            </div>
          </section>
        ) : (
          <form className="tarjeta" onSubmit={enviar} noValidate>
            <h2 style={{ marginTop: 0 }}>Tu pedido</h2>
            {!negocio.abierto_hoy && <p className="aviso aviso-alerta">El negocio avisó que hoy no abre. Puedes ver el menú, pero no pedir.</p>}
            {negocio.propio && <p className="aviso aviso-info">Este es tu negocio. Los pedidos se hacen desde la cuenta de un cliente.</p>}
            {negocio.esAdmin && (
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
            <p className="total"><span>Total</span> <strong>{formatoPesos(total)}</strong></p>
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
              <div className="aviso aviso-error" role="alert"><ul style={{ margin: 0, paddingLeft: "1.1rem" }}>{errores.map((e) => <li key={e}>{e}</li>)}</ul></div>
            )}
            {conSesion ? (
              <button type="submit" className="boton boton-principal boton-ancho" disabled={!puedePedir}>
                Enviar pedido por WhatsApp
              </button>
            ) : (
              <button type="button" className="boton boton-principal boton-ancho" disabled={!puedePedir || lineas.length === 0} onClick={guardarYEntrar}>
                Entrar para hacer el pedido
              </button>
            )}
            <p className="ayuda">Pagas directamente en el negocio al recoger. Antes de enviarlo verás cómo queda el mensaje.</p>
          </form>
        )}
      </aside>

      <dialog ref={dialogo} aria-labelledby="titulo-vista" onClose={alCerrar}>
        {vista && (
          <>
            <h2 id="titulo-vista" style={{ marginTop: 0 }}>{vista.folio ? "Pedido confirmado" : "Vista previa del mensaje"}</h2>
            <p>{vista.folio ? <>Tu pedido quedó guardado con el folio <span className="folio">{vista.folio}</span>. Así llegará al WhatsApp del negocio:</> : "Así llegará tu pedido al WhatsApp del negocio."}</p>
            <pre className="burbuja" tabIndex={0}>{vista.mensaje}</pre>
            {!negocio.whatsapp && <p className="ayuda">Este negocio no tiene un número publicado: WhatsApp te pedirá elegir el contacto.</p>}
            {errorVista && <p className="aviso aviso-error" role="alert">{errorVista}</p>}
            {vista.folio ? (
              <div className="acciones">
                <a href={urlWhatsApp(negocio.whatsapp, vista.mensaje)} target="_blank" rel="noopener noreferrer" className="boton boton-wa">Abrir WhatsApp</a>
                <button type="button" className="boton boton-sec" onClick={copiar}>Copiar mensaje</button>
                <Link href="/mis-pedidos" className="boton boton-sec">Ver mis pedidos</Link>
                <button type="button" className="boton boton-sec" onClick={cerrarDialogo}>Cerrar</button>
              </div>
            ) : (
              <div className="acciones">
                <button type="button" className="boton boton-principal" onClick={confirmar} disabled={enviando}>{enviando ? "Guardando pedido…" : "Confirmar pedido"}</button>
                <button type="button" className="boton boton-sec" onClick={cerrarDialogo} disabled={enviando}>Modificar pedido</button>
              </div>
            )}
            {copia && <p className="ayuda" role="status">{copia}</p>}
          </>
        )}
      </dialog>
    </div>
  );
}
