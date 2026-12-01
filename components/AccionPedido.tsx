"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { mensajeError } from "@/lib/formato";
import type { EstadoPedido } from "@/lib/tipos";

export default function AccionPedido({
  pedidoId, estado, texto, clase, confirmar,
}: { pedidoId: string; estado: EstadoPedido; texto: string; clase: string; confirmar?: string }) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  async function cambiar() {
    if (confirmar && !window.confirm(confirmar)) return;
    setOcupado(true);
    setError("");
    const { error } = await createClient().rpc("cambiar_estado_pedido", { p_pedido: pedidoId, p_estado: estado });
    setOcupado(false);
    if (error) return setError(mensajeError(error));
    router.refresh();
  }

  return (
    <>
      <button type="button" className={clase} onClick={cambiar} disabled={ocupado}>
        {ocupado ? "Guardando…" : texto}
      </button>
      {error && <span className="aviso aviso-error" role="alert" style={{ display: "block", width: "100%" }}>{error}</span>}
    </>
  );
}
