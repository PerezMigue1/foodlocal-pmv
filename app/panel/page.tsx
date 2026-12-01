import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { exigirRol } from "@/lib/sesion";
import { CLASE_ESTADO, TEXTO_ESTADO, estaCerrado, fechaHoraMexico, formatoPesos, hhmm, ofertaDeHoy, siguienteEstado } from "@/lib/formato";
import type { DetallePedido, Negocio, Pedido, Platillo } from "@/lib/tipos";
import AccionPedido from "@/components/AccionPedido";
import Refrescar from "@/components/Refrescar";
import EstadoHoy from "@/components/panel/EstadoHoy";
import EditorPlatillos from "@/components/panel/EditorPlatillos";
import DatosNegocio from "@/components/panel/DatosNegocio";

export const metadata: Metadata = { title: "Mi negocio" };
export const dynamic = "force-dynamic";

type PedidoNegocio = Pedido & { perfiles: { nombre: string; telefono: string | null } | null; pedido_detalle: DetallePedido[] };

const TEXTO_SIGUIENTE: Record<string, string> = { preparando: "Empezar a preparar", listo: "Marcar listo para recoger", entregado: "Marcar entregado" };

export default async function Panel() {
  const perfil = await exigirRol(["negocio"], "/panel");
  const supabase = await createClient();
  const { data: negocio } = await supabase.from("negocios").select("*").eq("propietario_id", perfil.id).single();
  if (!negocio) {
    return <p className="aviso aviso-error">No encontramos tu negocio. Escribe al equipo FoodLocal.</p>;
  }
  const n = negocio as Negocio;
  const [{ data: platillos }, { data: pedidos }] = await Promise.all([
    supabase.from("platillos").select("*").eq("negocio_id", n.id).order("nombre"),
    supabase.from("pedidos").select("*, perfiles(nombre, telefono), pedido_detalle(*)").eq("negocio_id", n.id).order("creado_en", { ascending: false }).limit(60),
  ]);
  const lista = (pedidos ?? []) as PedidoNegocio[];
  const activos = lista.filter((p) => !estaCerrado(p.estado));
  const cerrados = lista.filter((p) => estaCerrado(p.estado)).slice(0, 15);

  return (
    <>
      <Refrescar segundos={30} />
      <h1>{n.nombre}</h1>
      {n.estado === "pendiente" && (
        <p className="aviso aviso-alerta">Tu negocio está <b>en revisión</b>. Ya puedes cargar tu menú; los clientes lo verán cuando el equipo FoodLocal lo apruebe.</p>
      )}
      {n.estado === "suspendido" && <p className="aviso aviso-error">Tu negocio está suspendido y no aparece para los clientes. Escribe al equipo FoodLocal.</p>}
      {n.estado === "aprobado" && (
        <p className="ayuda">Tu página pública: <Link href={`/negocio/${n.id}`}>ver como cliente</Link></p>
      )}

      <EstadoHoy abiertoHoy={n.abierto_hoy} actualizadaHoy={ofertaDeHoy(n.oferta_actualizada_en)} ultima={n.oferta_actualizada_en ? fechaHoraMexico(n.oferta_actualizada_en) : null} negocioId={n.id} />

      <h2>Pedidos por atender ({activos.length})</h2>
      <p className="ayuda">La lista se actualiza sola cada 30 segundos.</p>
      {activos.length === 0 && <p className="vacio tarjeta">No tienes pedidos pendientes.</p>}
      {activos.map((p) => {
        const sig = siguienteEstado(p.estado);
        return (
          <article key={p.id} className="tarjeta pedido">
            <div className="pedido-cab">
              <div>
                <span className="folio">{p.folio}</span> · <b>Recoger {hhmm(p.hora_recogida)} h</b>
                <div className="ayuda">{p.perfiles?.nombre ?? "Cliente"} · pedido {fechaHoraMexico(p.creado_en)}</div>
              </div>
              <span className={CLASE_ESTADO[p.estado]}>{TEXTO_ESTADO[p.estado]}</span>
            </div>
            <ul>{p.pedido_detalle.map((d) => <li key={d.id}>{d.cantidad}x {d.nombre} ({formatoPesos(d.precio * d.cantidad)})</li>)}</ul>
            {p.nota && <p className="dato"><b>Nota:</b> {p.nota}</p>}
            <p className="dato"><b>Total a cobrar:</b> {formatoPesos(p.total)}</p>
            <div className="acciones">
              {sig && <AccionPedido pedidoId={p.id} estado={sig} texto={TEXTO_SIGUIENTE[sig]} clase="boton boton-principal" />}
              <AccionPedido pedidoId={p.id} estado="cancelado" texto="Cancelar" clase="boton boton-peligro" confirmar={`¿Cancelar el pedido ${p.folio}?`} />
            </div>
          </article>
        );
      })}

      <h2>Menú</h2>
      <EditorPlatillos negocioId={n.id} platillos={(platillos ?? []) as Platillo[]} />

      <h2>Datos del negocio</h2>
      <DatosNegocio negocio={n} />

      {cerrados.length > 0 && (
        <>
          <h2>Pedidos recientes cerrados</h2>
          <div className="tarjeta tabla-env">
            <table className="tabla">
              <thead><tr><th>Folio</th><th>Cliente</th><th>Total</th><th>Estado</th><th>Fecha</th></tr></thead>
              <tbody>
                {cerrados.map((p) => (
                  <tr key={p.id}>
                    <td className="folio">{p.folio}</td><td>{p.perfiles?.nombre ?? "Cliente"}</td><td>{formatoPesos(p.total)}</td>
                    <td><span className={CLASE_ESTADO[p.estado]}>{TEXTO_ESTADO[p.estado]}</span></td><td>{fechaHoraMexico(p.creado_en)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
