"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function BotonSalir() {
  const router = useRouter();
  const [saliendo, setSaliendo] = useState(false);
  async function salir() {
    setSaliendo(true);
    // Solo cierra la sesión de este dispositivo (no la de los demás).
    await createClient().auth.signOut({ scope: "local" });
    router.push("/");
    router.refresh();
  }
  return (
    <button type="button" onClick={salir} disabled={saliendo}>
      {saliendo ? "Saliendo…" : "Salir"}
    </button>
  );
}
