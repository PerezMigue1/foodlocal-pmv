import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { exigirRol } from "@/lib/sesion";
import { CLASE_ESTADO, TEXTO_ESTADO, fechaHoraMexico, formatoPesos, hhmm, ofertaDeHoy } from "@/lib/formato";
import type { DetallePedido, Negocio, Pedido, Platillo } from "@/lib/tipos";
import EstadoHoy from "@/components/panel/EstadoHoy";
import EditorPlatillos from "@/components/panel/EditorPlatillos";
import DatosNegocio from "@/components/panel/DatosNegocio";
import AccionesEstadoNegocio from "@/components/admin/AccionesEstadoNegocio";

export const metadata: Metadata = { title: "Administrar negocio" };
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ETIQUETA = { pendiente: "chip chip-alerta", aprobado: "chip chip-ok", suspendido: "chip chip-no" } as const;
const TEXTO = { pendiente: "En revisión", aprobado: "Publicado", suspendido: "Dado de baja" } as const;

type PedidoAdmin = Pedido & { perfiles: { nombre: string } | null; pedido_detalle: DetallePedido[] };
type NegocioAdmin = Negocio & { perfiles: { nombre: string } | null };

export default async function AdministrarNegocio({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await exigirRol(["admin"], `/admin/negocios/${id}`);
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from("negocios").select("*, perfiles(nombre)").eq("id", id).maybeSingle();
  if (!data) notFound();
  const n = data as NegocioAdmin;
  const [{ data: platillos }, { data: pedidos }, { data: cambios }] = await Promise.all([
    supabase.from("platillos").select("*").eq("negocio_id", n.id).order("nombre"),
    supabase.from("pedidos").select("*, perfiles(nombre), pedido_detalle(*)").eq("negocio_id", n.id).order("creado_en", { ascending: false }).limit(30),
    supabase.from("actualizaciones_oferta").select("id, detalle, por_admin, creado_en").eq("negocio_id", n.id).order("creado_en", { ascending: false }).limit(10),
  ]);
  const ps = (pedidos ?? []) as unknown as PedidoAdmin[];

  return (
    <>
      <Link href="/admin" className="volver">← Administración</Link>
      <h1>{n.nombre}</h1>
      <p className="dato">
        <span className={ETIQUETA[n.estado]}>{TEXTO[n.estado]}</span> Responsable: <b>{n.perfiles?.nombre ?? "Sin nombre"}</b>
      </p>
      <p className="ayuda">Los cambios que hagas aquí se ven al momento en el menú público y quedan registrados como hechos por el administrador.</p>
      <div className="acciones">
        <AccionesEstadoNegocio id={n.id} nombre={n.nombre} estado={n.estado} />
        <Link href={`/negocio/${n.id}`} className="boton boton-sec">Ver como cliente</Link>
      </div>

      <EstadoHoy
        abiertoHoy={n.abierto_hoy}
        actualizadaHoy={ofertaDeHoy(n.oferta_actualizada_en)}
        ultima={n.oferta_actualizada_en ? fechaHoraMexico(n.oferta_actualizada_en) : null}
        negocioId={n.id}
        comoAdmin
      />

      <h2>Menú</h2>
      <EditorPlatillos negocioId={n.id} platillos={(platillos ?? []) as Platillo[]} />

      <h2>Datos del negocio</h2>
      <DatosNegocio negocio={n} />

      <h2>Pedidos del negocio</h2>
      <p className="ayuda">Solo lectura: los pedidos los atiende el negocio.</p>
      <div className="tarjeta tabla-env">
        {ps.length === 0 ? <p className="vacio">Este negocio aún no recibe pedidos.</p> : (
          <table className="tabla">
            <thead><tr><th>Folio</th><th>Cliente</th><th>Platillos</th><th>Total</th><th>Recoger</th><th>Estado</th><th>Fecha</th></tr></thead>
            <tbody>
              {ps.map((p) => (
                <tr key={p.id}>
                  <td className="folio">{p.folio}</td>
                  <td>{p.perfiles?.nombre ?? ""}</td>
                  <td>{p.pedido_detalle.map((d) => `${d.cantidad}x ${d.nombre}`).join(", ")}</td>
                  <td>{formatoPesos(p.total)}</td>
                  <td>{hhmm(p.hora_recogida)}</td>
                  <td><span className={CLASE_ESTADO[p.estado]}>{TEXTO_ESTADO[p.estado]}</span></td>
                  <td>{fechaHoraMexico(p.creado_en)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <h2>Últimos cambios del menú</h2>
      <div className="tarjeta tabla-env">
        {(cambios ?? []).length === 0 ? <p className="vacio">Sin cambios registrados.</p> : (
          <table className="tabla">
            <thead><tr><th>Fecha</th><th>Cambio</th><th>Hecho por</th></tr></thead>
            <tbody>
              {(cambios ?? []).map((c) => (
                <tr key={c.id}>
                  <td>{fechaHoraMexico(c.creado_en)}</td>
                  <td>{c.detalle}</td>
                  <td>{c.por_admin ? <span className="chip chip-info">Administrador</span> : <span className="chip chip-neutro">Negocio</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
