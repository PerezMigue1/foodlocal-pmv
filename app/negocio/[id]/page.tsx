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

  const platillos = [...negocio.platillos].sort((a, b) => Number(b.disponible) - Number(a.disponible) || a.nombre.localeCompare(b.nombre));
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
        }}
        platillos={platillos}
        conSesion={!!perfil}
      >
        <section className="tarjeta">
          <h1>{negocio.nombre}</h1>
          {negocio.giro && <p className="giro">{negocio.giro}</p>}
          {!negocio.abierto_hoy ? (
            <span className="chip chip-no">Hoy no abre</span>
          ) : hoy ? (
            <span className="chip chip-ok">Menú actualizado hoy</span>
          ) : (
            <span className="chip chip-alerta">Menú sin confirmar hoy</span>
          )}
          <p className="dato"><b>Horario:</b> {negocio.dias}, de {hhmm(negocio.abre)} a {hhmm(negocio.cierra)} h</p>
          {negocio.direccion && <p className="dato"><b>Dirección:</b> {negocio.direccion}</p>}
        </section>
      </MenuYCarrito>
    </>
  );
}
