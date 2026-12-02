import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { obtenerPerfil } from "@/lib/sesion";
import { hhmm, ofertaDeHoy } from "@/lib/formato";
import type { Negocio, Platillo } from "@/lib/tipos";
import MenuYCarrito from "@/components/MenuYCarrito";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function cargar(id: string) {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("negocios").select("*, platillos(*)").eq("id", id).maybeSingle();
  return data as (Negocio & { platillos: Platillo[] }) | null;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const n = await cargar((await params).id);
  return { title: n?.nombre ?? "Negocio" };
}

export default async function PaginaNegocio({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [negocio, perfil] = await Promise.all([cargar(id), obtenerPerfil()]);
  if (!negocio) notFound();

  // Mismo orden en que el negocio dio de alta sus platillos (como en su oferta).
  const platillos = [...negocio.platillos].sort((a, b) => String(a.creado_en ?? "").localeCompare(String(b.creado_en ?? "")));
  const hoy = ofertaDeHoy(negocio.oferta_actualizada_en);

  return (
    <>
      <Link href="/" className="volver">← Todos los negocios</Link>
      {negocio.estado !== "aprobado" && (
        <p className="aviso aviso-alerta">Vista previa: este negocio todavía no es visible para los clientes (estado: {negocio.estado}).</p>
      )}
      <MenuYCarrito
        negocio={{
          id: negocio.id,
          nombre: negocio.nombre,
          abre: negocio.abre,
          cierra: negocio.cierra,
          abierto_hoy: negocio.abierto_hoy,
          whatsapp: negocio.whatsapp,
          aprobado: negocio.estado === "aprobado",
          propio: perfil?.id === negocio.propietario_id,
          esAdmin: perfil?.rol === "admin",
          demo: negocio.demo,
        }}
        platillos={platillos}
        conSesion={!!perfil}
      >
        {negocio.demo && (
          <p className="aviso aviso-info">
            <strong>Datos de demostración.</strong> El negocio, los platillos y los precios son de ejemplo para probar el recorrido. No se cobra nada y no se guarda tu pedido.
          </p>
        )}
        <section className="tarjeta">
          <h1>{negocio.nombre}</h1>
          {negocio.giro && <p className="giro">{negocio.giro}</p>}
          {negocio.demo ? (
            <span className="chip chip-demo">Oferta de demostración</span>
          ) : !negocio.abierto_hoy ? (
            <span className="chip chip-no">Hoy no abre</span>
          ) : hoy ? (
            <span className="chip chip-ok">Oferta actualizada hoy</span>
          ) : (
            <span className="chip chip-alerta">Sin confirmar: la oferta no se ha actualizado hoy</span>
          )}
          <p className="dato"><span className="dato-etiqueta">Horario</span> {negocio.dias}, de {hhmm(negocio.abre)} a {hhmm(negocio.cierra)} h</p>
          {negocio.direccion && <p className="dato"><span className="dato-etiqueta">Dirección</span> {negocio.direccion}</p>}
        </section>
      </MenuYCarrito>
    </>
  );
}
