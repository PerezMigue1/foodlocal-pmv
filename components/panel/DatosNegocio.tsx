"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { aMinutos, hhmm, mensajeError } from "@/lib/formato";
import type { Negocio } from "@/lib/tipos";

export default function DatosNegocio({ negocio }: { negocio: Negocio }) {
  const router = useRouter();
  const [d, setD] = useState({
    nombre: negocio.nombre, giro: negocio.giro, direccion: negocio.direccion, dias: negocio.dias,
    abre: hhmm(negocio.abre), cierra: hhmm(negocio.cierra), whatsapp: negocio.whatsapp ?? "",
  });
  const [error, setError] = useState("");
  const [ok, setOk] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const cambiar = (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement>) => { setOk(false); setD({ ...d, [k]: e.target.value }); };

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setOk(false);
    const wa = d.whatsapp.replace(/\D/g, "");
    if (d.nombre.trim().length < 2) return setError("Escribe el nombre del negocio.");
    if (isNaN(aMinutos(d.abre)) || isNaN(aMinutos(d.cierra)) || aMinutos(d.abre) >= aMinutos(d.cierra)) {
      return setError("La hora de apertura debe ser antes que la de cierre.");
    }
    if (wa && (wa.length < 10 || wa.length > 15)) return setError("El WhatsApp debe tener de 10 a 15 dígitos, o déjalo vacío.");
    setOcupado(true);
    const { error } = await createClient().from("negocios").update({
      nombre: d.nombre.trim(), giro: d.giro.trim(), direccion: d.direccion.trim(), dias: d.dias.trim() || "Lunes a sábado",
      abre: d.abre, cierra: d.cierra, whatsapp: wa || null,
    }).eq("id", negocio.id);
    setOcupado(false);
    if (error) return setError(mensajeError(error));
    setError("");
    setOk(true);
    router.refresh();
  }

  return (
    <form className="tarjeta" onSubmit={guardar} noValidate>
      <div className="campo"><label htmlFor="n-nombre">Nombre del negocio</label><input id="n-nombre" type="text" value={d.nombre} maxLength={80} onChange={cambiar("nombre")} /></div>
      <div className="campo"><label htmlFor="n-giro">Giro</label><input id="n-giro" type="text" placeholder="Ej. Comida casera, antojitos" value={d.giro} maxLength={80} onChange={cambiar("giro")} /></div>
      <div className="campo"><label htmlFor="n-dir">Dirección</label><input id="n-dir" type="text" value={d.direccion} maxLength={160} onChange={cambiar("direccion")} /></div>
      <div className="campo"><label htmlFor="n-dias">Días que abre</label><input id="n-dias" type="text" placeholder="Lunes a sábado" value={d.dias} maxLength={60} onChange={cambiar("dias")} /></div>
      <div className="fila">
        <div className="campo"><label htmlFor="n-abre">Abre</label><input id="n-abre" type="time" value={d.abre} onChange={cambiar("abre")} /></div>
        <div className="campo"><label htmlFor="n-cierra">Cierra</label><input id="n-cierra" type="time" value={d.cierra} onChange={cambiar("cierra")} /></div>
      </div>
      <div className="campo">
        <label htmlFor="n-wa">WhatsApp (opcional)</label>
        <input id="n-wa" type="tel" inputMode="numeric" placeholder="10 dígitos" value={d.whatsapp} onChange={cambiar("whatsapp")} />
        <p className="ayuda">Si lo escribes, tus clientes verán un botón para avisarte por WhatsApp después de pedir.</p>
      </div>
      {error && <p className="aviso aviso-error" role="alert">{error}</p>}
      {ok && <p className="aviso aviso-ok" role="status">Datos guardados.</p>}
      <button type="submit" className="boton boton-principal" disabled={ocupado}>{ocupado ? "Guardando…" : "Guardar datos"}</button>
    </form>
  );
}
