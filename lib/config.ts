// Datos públicos del proyecto de Supabase. La llave publicable puede ir en el navegador:
// lo que protege los datos son las políticas RLS y las funciones de la base.
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://iampsfbllpizgslwxgsu.supabase.co";

export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_wk0K-IfekpcJd5ejnZCLgg_2sM7Jy7y";

export const ZONA_HORARIA = "America/Mexico_City";
export const VERSION = "v1.0";
