"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { aMinutos, hhmm, mensajeError } from "@/lib/formato";
import type { Negocio, Platillo } from "@/lib/tipos";

// Editor "Oferta del día": datos del negocio y sus platillos en un solo formulario
// (la misma forma que el generador de la v0.1), pero guarda directo en la base.
interface FilaPlatillo { clave: string; id?: string; nombre: string; precio: string; descripcion: string; disponible: boolean }

let contador = 0;
const nuevaClave = () => "nuevo-" + ++contador;

function aFila(p: Platillo): FilaPlatillo {
  return { clave: p.id, id: p.id, nombre: p.nombre, precio: String(Number(p.precio)), descripcion: p.descripcion, disponible: p.disponible };
}

export default function EditorOferta({ negocio, platillos }: { negocio: Negocio; platillos: Platillo[] }) {
  const router = useRouter();
  const [d, setD] = useState({
    nombre: negocio.nombre, giro: negocio.giro, direccion: negocio.direccion, dias: negocio.dias,
    abre: hhmm(negocio.abre), cierra: hhmm(negocio.cierra), whatsapp: negocio.whatsapp ?? "",
  });
  const [filas, setFilas] = useState<FilaPlatillo[]>(platillos.map(aFila));
  const [errores, setErrores] = useState<string[]>([]);
  const [resultado, setResultado] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const campo = (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement>) => { setResultado(""); setD({ ...d, [k]: e.target.value }); };
  function cambiarFila(clave: string, cambios: Partial<FilaPlatillo>) {
    setResultado("");
    setFilas((fs) => fs.map((f) => (f.clave === clave ? { ...f, ...cambios } : f)));
  }

  function validar(): string[] {
    const e: string[] = [];
    if (d.nombre.trim().length < 2) e.push("Escribe el nombre del negocio.");
    if (isNaN(aMinutos(d.abre)) || isNaN(aMinutos(d.cierra)) || aMinutos(d.abre) >= aMinutos(d.cierra)) {
      e.push("La hora en que abre debe ser antes de la hora en que cierra.");
    }
    const wa = d.whatsapp.replace(/\D/g, "");
    if (wa && (wa.length < 10 || wa.length > 15)) e.push("El WhatsApp debe tener 10 dígitos (o de 10 a 15 con lada), o quedar vacío.");
    const vistos = new Set<string>();
    filas.forEach((f, i) => {
      const n = f.nombre.trim().replace(/\s+/g, " ");
      const etiqueta = `Platillo ${i + 1}`;
      if (!n) e.push(`${etiqueta}: escribe el nombre.`);
      const p = Number(f.precio);
      if (!f.precio.trim() || !isFinite(p) || p <= 0) e.push(`${etiqueta}: el precio debe ser mayor que 0.`);
      if (p > 99999) e.push(`${etiqueta}: el precio es demasiado alto.`);
      if (f.descripcion.length > 200) e.push(`${etiqueta}: la descripción debe tener máximo 200 caracteres.`);
      const k = n.toLowerCase();
      if (k && vistos.has(k)) e.push(`${etiqueta}: «${n}» está repetido.`);
      vistos.add(k);
    });
    return e;
  }

  async function guardar(ev: React.FormEvent) {
    ev.preventDefault();
    setResultado("");
    const e = validar();
    setErrores(e);
    if (e.length) return;
    setOcupado(true);
    const supabase = createClient();
    try {
      // 1) Datos del negocio
      const wa = d.whatsapp.replace(/\D/g, "");
      const { error: eNeg } = await supabase.from("negocios").update({
        nombre: d.nombre.trim(), giro: d.giro.trim(), direccion: d.direccion.trim(), dias: d.dias.trim() || "Lunes a sábado",
        abre: d.abre, cierra: d.cierra, whatsapp: wa || null,
      }).eq("id", negocio.id);
      if (eNeg) throw eNeg;

      // 2) Platillos quitados
      const quedan = new Set(filas.filter((f) => f.id).map((f) => f.id));
      for (const p of platillos) {
        if (!quedan.has(p.id)) {
          const { error } = await supabase.from("platillos").delete().eq("id", p.id);
          if (error) throw error;
        }
      }
      // 3) Platillos cambiados y nuevos, en orden
      for (const f of filas) {
        const datos = { nombre: f.nombre.trim().replace(/\s+/g, " "), precio: Number(f.precio), descripcion: f.descripcion.trim(), disponible: f.disponible };
        if (f.id) {
          const antes = platillos.find((p) => p.id === f.id);
          const cambio = !antes || antes.nombre !== datos.nombre || Number(antes.precio) !== datos.precio || antes.descripcion !== datos.descripcion || antes.disponible !== datos.disponible;
          if (cambio) {
            const { error } = await supabase.from("platillos").update(datos).eq("id", f.id);
            if (error) throw error;
          }
        } else {
          const { error } = await supabase.from("platillos").insert({ ...datos, negocio_id: negocio.id });
          if (error) throw error;
        }
      }
      // 4) Si nada del menú cambió, se cuenta como confirmación del día.
      const sinCambios = filas.every((f) => {
        const a = platillos.find((p) => p.id === f.id);
        return a && a.nombre === f.nombre.trim().replace(/\s+/g, " ") && Number(a.precio) === Number(f.precio) && a.descripcion === f.descripcion.trim() && a.disponible === f.disponible;
      }) && filas.length === platillos.length;
      if (sinCambios) {
        const { error } = await supabase.rpc("confirmar_oferta", { p_negocio: negocio.id });
        if (error) throw error;
      }
      const disponibles = filas.filter((f) => f.disponible).length;
      const hora = new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
      const agotados = filas.length - disponibles;
      const pl = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
      setResultado(`Listo: ${pl(filas.length, "platillo", "platillos")} (${pl(disponibles, "disponible", "disponibles")}, ${pl(agotados, "agotado", "agotados")}), oferta guardada a las ${hora}. Los clientes ya la ven.`);
      router.refresh();
    } catch (err) {
      setErrores([mensajeError(err)]);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <form onSubmit={guardar} noValidate>
      <h2>Oferta del día</h2>
      <section className="tarjeta">
        <h3 className="subtitulo">Negocio</h3>
        <div className="campo"><label htmlFor="o-nombre">Nombre del negocio</label><input id="o-nombre" type="text" value={d.nombre} maxLength={80} onChange={campo("nombre")} /></div>
        <div className="campo"><label htmlFor="o-giro">Giro</label><input id="o-giro" type="text" placeholder="Ej. Comida casera tradicional" value={d.giro} maxLength={80} onChange={campo("giro")} /></div>
        <div className="campo"><label htmlFor="o-dir">Dirección</label><input id="o-dir" type="text" value={d.direccion} maxLength={160} onChange={campo("direccion")} /></div>
        <div className="campo"><label htmlFor="o-dias">Días de atención</label><input id="o-dias" type="text" placeholder="Lunes a sábado" value={d.dias} maxLength={60} onChange={campo("dias")} /></div>
        <div className="fila">
          <div className="campo"><label htmlFor="o-abre">Abre</label><input id="o-abre" type="time" value={d.abre} onChange={campo("abre")} /></div>
          <div className="campo"><label htmlFor="o-cierra">Cierra</label><input id="o-cierra" type="time" value={d.cierra} onChange={campo("cierra")} /></div>
        </div>
        <div className="campo">
          <label htmlFor="o-wa">WhatsApp del negocio (opcional)</label>
          <input id="o-wa" type="tel" inputMode="numeric" placeholder="Ej. 771 123 4567" value={d.whatsapp} onChange={campo("whatsapp")} />
          <p className="ayuda">Publícalo solo si el negocio lo autorizó. Con 10 dígitos se agrega el 52 de México. Vacío: WhatsApp deja elegir el contacto.</p>
        </div>

        <h3 className="subtitulo">Platillos</h3>
        {filas.length === 0 && <p className="vacio">Agrega el primer platillo de la oferta.</p>}
        {filas.map((f, i) => (
          <fieldset key={f.clave} className="editor">
            <legend className="subtitulo">Platillo {i + 1}</legend>
            <div className="campo"><label htmlFor={`n-${f.clave}`}>Nombre</label><input id={`n-${f.clave}`} type="text" value={f.nombre} maxLength={80} onChange={(e) => cambiarFila(f.clave, { nombre: e.target.value })} /></div>
            <div className="campo"><label htmlFor={`p-${f.clave}`}>Precio en pesos</label><input id={`p-${f.clave}`} type="number" inputMode="decimal" min="0" step="0.5" value={f.precio} onChange={(e) => cambiarFila(f.clave, { precio: e.target.value })} /></div>
            <div className="campo"><label htmlFor={`d-${f.clave}`}>Descripción (opcional)</label><textarea id={`d-${f.clave}`} rows={2} maxLength={200} value={f.descripcion} onChange={(e) => cambiarFila(f.clave, { descripcion: e.target.value })} /></div>
            <label className="casilla"><input type="checkbox" checked={f.disponible} onChange={(e) => cambiarFila(f.clave, { disponible: e.target.checked })} /> Disponible hoy</label>
            <button type="button" className="boton boton-quitar" onClick={() => { setResultado(""); setFilas((fs) => fs.filter((x) => x.clave !== f.clave)); }}>Quitar este platillo</button>
          </fieldset>
        ))}
        <button type="button" className="boton boton-sec" onClick={() => { setResultado(""); setFilas((fs) => [...fs, { clave: nuevaClave(), nombre: "", precio: "", descripcion: "", disponible: true }]); }}>
          Agregar platillo
        </button>
      </section>

      {errores.length > 0 && (
        <div className="aviso aviso-error" role="alert"><ul style={{ margin: 0, paddingLeft: "1.1rem" }}>{errores.map((e) => <li key={e}>{e}</li>)}</ul></div>
      )}
      <button type="submit" className="boton boton-principal boton-ancho" disabled={ocupado}>{ocupado ? "Guardando oferta…" : "Guardar oferta"}</button>
      {resultado && <p className="aviso aviso-ok" role="status">{resultado}</p>}
    </form>
  );
}
