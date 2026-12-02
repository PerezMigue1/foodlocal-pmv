"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { mensajeError } from "@/lib/formato";

export default function EstadoHoy({
  abiertoHoy, actualizadaHoy, ultima, negocioId, comoAdmin = false,
}: { abiertoHoy: boolean; actualizadaHoy: boolean; ultima: string | null; negocioId: string; comoAdmin?: boolean }) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  async function ejecutar(fn: () => PromiseLike<{ error: unknown }>) {
    setOcupado(true);
    setError("");
    const { error } = await fn();
    setOcupado(false);
    if (error) return setError(mensajeError(error));
    router.refresh();
  }

  const supabase = createClient();

  return (
    <section className="tarjeta">
      <h2 style={{ marginTop: 0 }}>Hoy</h2>
      <p className="dato">
        {abiertoHoy ? <span className="chip chip-ok">Abierto hoy</span> : <span className="chip chip-no">Hoy no abre</span>}
        {actualizadaHoy ? <span className="chip chip-ok">Menú confirmado hoy</span> : <span className="chip chip-alerta">Menú sin confirmar hoy</span>}
      </p>
      <p className="ayuda">
        {ultima ? `Última actualización: ${ultima}.` : "Aún no actualizas tu menú."} Al cambiar un platillo el menú queda confirmado; si hoy es igual que ayer, solo confírmalo.
      </p>
      <div className="acciones">
        <button type="button" className="boton boton-principal" disabled={ocupado || !abiertoHoy} onClick={() => ejecutar(() => supabase.rpc("confirmar_oferta", comoAdmin ? { p_negocio: negocioId } : {}))}>
          Confirmar menú de hoy
        </button>
        <button
          type="button"
          className={abiertoHoy ? "boton boton-peligro" : "boton boton-sec"}
          disabled={ocupado}
          onClick={() => ejecutar(() => supabase.from("negocios").update({ abierto_hoy: !abiertoHoy }).eq("id", negocioId))}
        >
          {abiertoHoy ? "Hoy no abro" : "Hoy sí abro"}
        </button>
      </div>
      {error && <p className="aviso aviso-error" role="alert">{error}</p>}
    </section>
  );
}
