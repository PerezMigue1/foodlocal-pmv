import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { exigirRol } from "@/lib/sesion";
import { fechaHoraMexico, ofertaDeHoy } from "@/lib/formato";
import type { Negocio, Platillo } from "@/lib/tipos";
import EstadoHoy from "@/components/panel/EstadoHoy";
import EditorOferta from "@/components/panel/EditorOferta";

export const metadata: Metadata = { title: "Mi negocio" };
export const dynamic = "force-dynamic";

export default async function Panel() {
  const perfil = await exigirRol(["negocio"], "/panel");
  const supabase = await createClient();
  const { data: negocio } = await supabase.from("negocios").select("*").eq("propietario_id", perfil.id).single();
  if (!negocio) {
    return <p className="aviso aviso-error">No encontramos tu negocio. Escribe al equipo FoodLocal.</p>;
  }
  const n = negocio as Negocio;
  const { data: platillos } = await supabase.from("platillos").select("*").eq("negocio_id", n.id).order("creado_en");

  return (
    <>
      <h1>{n.nombre}</h1>
      {n.estado === "pendiente" && (
        <p className="aviso aviso-alerta">Tu negocio está <b>en revisión</b>. Ya puedes cargar tu menú; los clientes lo verán cuando el equipo FoodLocal lo apruebe.</p>
      )}
      {n.estado === "suspendido" && <p className="aviso aviso-error">Tu negocio está dado de baja y no aparece para los clientes. Escribe al equipo FoodLocal.</p>}
      {n.estado === "aprobado" && (
        <p className="ayuda">Tu página pública: <Link href={`/negocio/${n.id}`}>ver como cliente</Link></p>
      )}
      <p className="ayuda">Los pedidos te llegan directo a tu WhatsApp. FoodLocal no los guarda: revisa que tu número esté bien escrito en la oferta.</p>

      <EstadoHoy abiertoHoy={n.abierto_hoy} actualizadaHoy={ofertaDeHoy(n.oferta_actualizada_en)} ultima={n.oferta_actualizada_en ? fechaHoraMexico(n.oferta_actualizada_en) : null} negocioId={n.id} />

      <EditorOferta negocio={n} platillos={(platillos ?? []) as Platillo[]} />
    </>
  );
}
