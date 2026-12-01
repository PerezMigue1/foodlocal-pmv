import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { obtenerPerfil } from "@/lib/sesion";
import FormAcceso from "@/components/FormAcceso";

export const metadata: Metadata = { title: "Entrar" };

function destinoSeguro(v: string | undefined): string {
  return v && v.startsWith("/") && !v.startsWith("//") ? v : "";
}

export default async function Ingresar({
  searchParams,
}: { searchParams: Promise<{ siguiente?: string; modo?: string; tipo?: string; error?: string }> }) {
  const sp = await searchParams;
  const siguiente = destinoSeguro(sp.siguiente);
  const perfil = await obtenerPerfil();
  if (perfil) redirect(siguiente || (perfil.rol === "admin" ? "/admin" : perfil.rol === "negocio" ? "/panel" : "/"));
  return (
    <div className="angosto">
      {sp.error && <p className="aviso aviso-error">No se pudo confirmar tu correo. El enlace pudo haber vencido; inicia sesión o regístrate de nuevo.</p>}
      <FormAcceso
        siguiente={siguiente}
        modoInicial={sp.modo === "registro" ? "registro" : "entrar"}
        tipoInicial={sp.tipo === "negocio" ? "negocio" : "cliente"}
      />
    </div>
  );
}
