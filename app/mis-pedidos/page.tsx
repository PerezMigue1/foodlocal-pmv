import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { exigirRol } from "@/lib/sesion";
import { CLASE_ESTADO, TEXTO_ESTADO, fechaHoraMexico, formatoPesos, hhmm } from "@/lib/formato";
import type { DetallePedido, Pedido } from "@/lib/tipos";
import AccionPedido from "@/components/AccionPedido";
import Refrescar from "@/components/Refrescar";

export const metadata: Metadata = { title: "Mis pedidos" };
export const dynamic = "force-dynamic";

type PedidoCliente = Pedido & { negocios: { nombre: string; direccion: string } | null; pedido_detalle: DetallePedido[] };

export default async function MisPedidos() {
  const perfil = await exigirRol(["cliente", "negocio", "admin"], "/mis-pedidos");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pedidos")
    .select("*, negocios(nombre, direccion), pedido_detalle(*)")
    .eq("cliente_id", perfil.id)
    .order("creado_en", { ascending: false })
    .limit(50);
  const pedidos = (data ?? []) as PedidoCliente[];

  return (
    <div className="angosto">
      <Refrescar segundos={30} />
      <h1>Mis pedidos</h1>
      <p className="ayuda">El estado se actualiza solo cada 30 segundos.</p>
      {error && <p className="aviso aviso-error">No se pudieron cargar tus pedidos. Recarga la página.</p>}
      {!error && pedidos.length === 0 && (
        <div className="tarjeta">
          <p className="vacio">Todavía no haces pedidos.</p>
          <Link href="/" className="boton boton-principal">Ver negocios</Link>
        </div>
      )}
      {pedidos.map((p) => (
        <article key={p.id} className="tarjeta pedido">
          <div className="pedido-cab">
            <div>
              <h2 style={{ margin: 0 }}>{p.negocios?.nombre ?? "Negocio no disponible"}</h2>
              <span className="folio">{p.folio}</span> · <span className="ayuda">{fechaHoraMexico(p.creado_en)}</span>
            </div>
            <span className={CLASE_ESTADO[p.estado]}>{TEXTO_ESTADO[p.estado]}</span>
          </div>
          <ul>
            {p.pedido_detalle.map((d) => (
              <li key={d.id}>{d.cantidad}x {d.nombre} ({formatoPesos(d.precio * d.cantidad)})</li>
            ))}
          </ul>
          <p className="dato"><b>Total:</b> {formatoPesos(p.total)} · <b>Recoger:</b> {hhmm(p.hora_recogida)} h</p>
          {p.negocios?.direccion && <p className="dato"><b>Dónde:</b> {p.negocios.direccion}</p>}
          {p.nota && <p className="dato"><b>Nota:</b> {p.nota}</p>}
          {p.estado === "recibido" && (
            <div className="acciones">
              <AccionPedido pedidoId={p.id} estado="cancelado" texto="Cancelar pedido" clase="boton boton-peligro" confirmar="¿Cancelar este pedido?" />
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
