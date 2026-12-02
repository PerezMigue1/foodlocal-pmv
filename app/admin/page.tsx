import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { exigirRol } from "@/lib/sesion";
import { fechaMexico, ofertaDeHoy } from "@/lib/formato";
import type { Negocio, Perfil } from "@/lib/tipos";
import AccionesEstadoNegocio from "@/components/admin/AccionesEstadoNegocio";

export const metadata: Metadata = { title: "Administración" };
export const dynamic = "force-dynamic";

type NegocioAdmin = Negocio & { perfiles: { nombre: string } | null };

const ETIQUETA_NEGOCIO = { pendiente: "chip chip-alerta", aprobado: "chip chip-ok", suspendido: "chip chip-no" } as const;
const TEXTO_NEGOCIO = { pendiente: "En revisión", aprobado: "Publicado", suspendido: "Dado de baja" } as const;

export default async function Admin() {
  await exigirRol(["admin"], "/admin");
  const supabase = await createClient();
  const hace7 = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
  const [{ data: negocios }, { data: perfiles }, { data: cambios }] = await Promise.all([
    supabase.from("negocios").select("*, perfiles(nombre)").order("creado_en", { ascending: false }),
    supabase.from("perfiles").select("id, rol, nombre, telefono"),
    supabase.from("actualizaciones_oferta").select("negocio_id, creado_en").eq("por_admin", false).gte("creado_en", hace7),
  ]);
  const ns = (negocios ?? []) as NegocioAdmin[];
  const ps = (perfiles ?? []) as Perfil[];

  const porRol = (r: string) => ps.filter((p) => p.rol === r).length;
  // La demostración no cuenta en los indicadores.
  const aprobados = ns.filter((n) => n.estado === "aprobado" && !n.demo);
  const pendientes = ns.filter((n) => n.estado === "pendiente");
  const suspendidos = ns.filter((n) => n.estado === "suspendido");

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
      <h1>Administración</h1>

      <div className="indicadores">
        <div className="indicador"><strong>{aprobados.length}</strong><span>negocios publicados</span></div>
        <div className="indicador"><strong>{pendientes.length}</strong><span>negocios por aprobar</span></div>
        <div className="indicador"><strong>{suspendidos.length}</strong><span>negocios dados de baja</span></div>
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

      <h2>Usuarios</h2>
      <div className="tarjeta">
        <p className="dato">Cuentas de negocio: <b>{porRol("negocio")}</b> · Administradores: <b>{porRol("admin")}</b></p>
        <p className="ayuda">Los clientes no crean cuenta: arman su pedido y lo envían por WhatsApp. FoodLocal no guarda pedidos ni datos de clientes.</p>
      </div>
    </>
  );
}
