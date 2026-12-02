import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { exigirRol } from "@/lib/sesion";
import { CLASE_ESTADO, TEXTO_ESTADO, fechaHoraMexico, fechaMexico, formatoPesos, ofertaDeHoy } from "@/lib/formato";
import type { EstadoPedido, Negocio, Perfil } from "@/lib/tipos";
import AccionesEstadoNegocio from "@/components/admin/AccionesEstadoNegocio";
import Refrescar from "@/components/Refrescar";

export const metadata: Metadata = { title: "Administración" };
export const dynamic = "force-dynamic";

type NegocioAdmin = Negocio & { perfiles: { nombre: string } | null };
type PedidoAdmin = { id: string; folio: string; total: number; estado: EstadoPedido; creado_en: string; negocio_id: string; negocios: { nombre: string } | null; perfiles: { nombre: string } | null };

const ETIQUETA_NEGOCIO = { pendiente: "chip chip-alerta", aprobado: "chip chip-ok", suspendido: "chip chip-no" } as const;
const TEXTO_NEGOCIO = { pendiente: "En revisión", aprobado: "Publicado", suspendido: "Dado de baja" } as const;

export default async function Admin() {
  await exigirRol(["admin"], "/admin");
  const supabase = await createClient();
  const hace7 = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
  const [{ data: negocios }, { data: perfiles }, { data: pedidos }, { data: cambios }] = await Promise.all([
    supabase.from("negocios").select("*, perfiles(nombre)").order("creado_en", { ascending: false }),
    supabase.from("perfiles").select("id, rol, nombre, telefono"),
    supabase.from("pedidos").select("id, folio, total, estado, creado_en, negocio_id, negocios(nombre), perfiles(nombre)").order("creado_en", { ascending: false }).limit(500),
    supabase.from("actualizaciones_oferta").select("negocio_id, creado_en").eq("por_admin", false).gte("creado_en", hace7),
  ]);
  const ns = (negocios ?? []) as NegocioAdmin[];
  const ps = (perfiles ?? []) as Perfil[];
  const pd = (pedidos ?? []) as unknown as PedidoAdmin[];

  const porRol = (r: string) => ps.filter((p) => p.rol === r).length;
  // La demostración no cuenta en los indicadores.
  const aprobados = ns.filter((n) => n.estado === "aprobado" && !n.demo);
  const pendientes = ns.filter((n) => n.estado === "pendiente");
  const entregados = pd.filter((p) => p.estado === "entregado");
  const vendido = entregados.reduce((s, p) => s + Number(p.total), 0);
  const hoy = fechaMexico(new Date());
  const pedidosHoy = pd.filter((p) => fechaMexico(p.creado_en) === hoy).length;

  // H1: días (de los últimos 7) en que cada negocio aprobado actualizó o confirmó su menú él mismo
  // (los cambios hechos por el admin no cuentan).
  const diasPorNegocio = new Map<string, Set<string>>();
  for (const c of cambios ?? []) {
    const s = diasPorNegocio.get(c.negocio_id) ?? new Set<string>();
    s.add(fechaMexico(c.creado_en));
    diasPorNegocio.set(c.negocio_id, s);
  }
  const diasPosibles = aprobados.length * 7;
  const diasConUso = aprobados.reduce((s, n) => s + (diasPorNegocio.get(n.id)?.size ?? 0), 0);
  const uso = diasPosibles ? Math.round((diasConUso / diasPosibles) * 100) : 0;

  return (
    <>
      <Refrescar segundos={60} />
      <h1>Administración</h1>

      <div className="indicadores">
        <div className="indicador"><strong>{aprobados.length}</strong><span>negocios publicados</span></div>
        <div className="indicador"><strong>{pendientes.length}</strong><span>negocios por aprobar</span></div>
        <div className="indicador"><strong>{porRol("cliente")}</strong><span>clientes registrados</span></div>
        <div className="indicador"><strong>{pedidosHoy}</strong><span>pedidos hoy</span></div>
        <div className="indicador"><strong>{pd.length}</strong><span>pedidos en total</span></div>
        <div className="indicador"><strong>{formatoPesos(vendido)}</strong><span>en pedidos entregados</span></div>
        <div className="indicador"><strong>{uso}%</strong><span>días-negocio con menú actualizado (7 días: {diasConUso} de {diasPosibles})</span></div>
      </div>

      <h2>Negocios</h2>
      <div className="tarjeta tabla-env">
        {ns.length === 0 ? <p className="vacio">Aún no se registra ningún negocio.</p> : (
          <table className="tabla">
            <thead><tr><th>Negocio</th><th>Responsable</th><th>Estado</th><th>Menú</th><th>Días con menú (7, por el negocio)</th><th>Acciones</th></tr></thead>
            <tbody>
              {ns.map((n) => (
                <tr key={n.id}>
                  <td><Link href={`/admin/negocios/${n.id}`}><b>{n.nombre}</b></Link>{n.demo && <> <span className="chip chip-demo">Demostración</span></>}<div className="ayuda">{n.giro}</div><Link href={`/negocio/${n.id}`} className="ayuda">Ver como cliente</Link></td>
                  <td>{n.perfiles?.nombre ?? ""}</td>
                  <td><span className={ETIQUETA_NEGOCIO[n.estado]}>{TEXTO_NEGOCIO[n.estado]}</span></td>
                  <td>{!n.abierto_hoy ? <span className="chip chip-no">Hoy no abre</span> : ofertaDeHoy(n.oferta_actualizada_en) ? <span className="chip chip-ok">Hoy</span> : <span className="chip chip-alerta">Sin confirmar</span>}</td>
                  <td>{n.demo ? "No cuenta" : `${diasPorNegocio.get(n.id)?.size ?? 0} de 7`}</td>
                  <td>
                    <div className="acciones" style={{ marginTop: 0 }}>
                      <Link href={`/admin/negocios/${n.id}`} className="boton boton-sec">Administrar</Link>
                      <AccionesEstadoNegocio id={n.id} nombre={n.nombre} estado={n.estado} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <h2>Pedidos recientes</h2>
      <div className="tarjeta tabla-env">
        {pd.length === 0 ? <p className="vacio">Aún no hay pedidos.</p> : (
          <table className="tabla">
            <thead><tr><th>Folio</th><th>Negocio</th><th>Cliente</th><th>Total</th><th>Estado</th><th>Fecha</th></tr></thead>
            <tbody>
              {pd.slice(0, 30).map((p) => (
                <tr key={p.id}>
                  <td className="folio">{p.folio}</td><td>{p.negocios?.nombre ?? ""}</td><td>{p.perfiles?.nombre ?? ""}</td>
                  <td>{formatoPesos(p.total)}</td><td><span className={CLASE_ESTADO[p.estado]}>{TEXTO_ESTADO[p.estado]}</span></td><td>{fechaHoraMexico(p.creado_en)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <h2>Usuarios</h2>
      <div className="tarjeta">
        <p className="dato">Clientes: <b>{porRol("cliente")}</b> · Negocios: <b>{porRol("negocio")}</b> · Administradores: <b>{porRol("admin")}</b></p>
      </div>
    </>
  );
}
