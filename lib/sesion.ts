import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Perfil, Rol } from "@/lib/tipos";

// Perfil del usuario con sesión verificada (getClaims), o null.
export async function obtenerPerfil(): Promise<Perfil | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) return null;
  const { data: perfil } = await supabase.from("perfiles").select("id, rol, nombre, telefono").eq("id", uid).single();
  return (perfil as Perfil) ?? null;
}

// Exige sesión y uno de los roles; si no, redirige.
export async function exigirRol(roles: Rol[], ruta: string): Promise<Perfil> {
  const perfil = await obtenerPerfil();
  if (!perfil) redirect("/ingresar?siguiente=" + encodeURIComponent(ruta));
  if (!roles.includes(perfil.rol)) redirect("/");
  return perfil;
}
