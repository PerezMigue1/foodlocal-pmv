"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { mensajeError } from "@/lib/formato";

type Modo = "entrar" | "registro";
type Tipo = "cliente" | "negocio";

export default function FormAcceso({
  siguiente, modoInicial, tipoInicial,
}: { siguiente: string; modoInicial: Modo; tipoInicial: Tipo }) {
  const router = useRouter();
  const [modo, setModo] = useState<Modo>(modoInicial);
  const [tipo, setTipo] = useState<Tipo>(tipoInicial);
  const [nombre, setNombre] = useState("");
  const [negocio, setNegocio] = useState("");
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function irSegunRol() {
    const supabase = createClient();
    const { data: claims } = await supabase.auth.getClaims();
    const uid = claims?.claims?.sub;
    let destino = siguiente || "/";
    if (!siguiente && uid) {
      const { data } = await supabase.from("perfiles").select("rol").eq("id", uid).single();
      if (data?.rol === "admin") destino = "/admin";
      else if (data?.rol === "negocio") destino = "/panel";
    }
    router.replace(destino);
    router.refresh();
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setAviso("");
    const c = correo.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) return setError("Escribe un correo válido.");
    if (clave.length < 6) return setError("La contraseña debe tener al menos 6 caracteres.");
    const supabase = createClient();
    setEnviando(true);
    try {
      if (modo === "entrar") {
        const { error } = await supabase.auth.signInWithPassword({ email: c, password: clave });
        if (error) throw error;
        await irSegunRol();
        return;
      }
      if (nombre.trim().length < 2) throw new Error("Escribe tu nombre.");
      if (tipo === "negocio" && negocio.trim().length < 2) throw new Error("Escribe el nombre de tu negocio.");
      const { data, error } = await supabase.auth.signUp({
        email: c,
        password: clave,
        options: {
          data: { rol: tipo, nombre: nombre.trim(), nombre_negocio: tipo === "negocio" ? negocio.trim() : undefined },
          emailRedirectTo: `${window.location.origin}/auth/callback?siguiente=${encodeURIComponent(siguiente || (tipo === "negocio" ? "/panel" : "/"))}`,
        },
      });
      if (error) throw error;
      if (data.session) {
        await irSegunRol();
        return;
      }
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        throw new Error("User already registered");
      }
      setAviso(`Te enviamos un correo a ${c}. Abre el enlace para confirmar tu cuenta y luego inicia sesión.`);
      setModo("entrar");
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="tarjeta">
      <div className="pestanas" role="tablist" aria-label="Acceso">
        <button type="button" role="tab" className="boton boton-sec" aria-selected={modo === "entrar"} onClick={() => { setModo("entrar"); setError(""); }}>Entrar</button>
        <button type="button" role="tab" className="boton boton-sec" aria-selected={modo === "registro"} onClick={() => { setModo("registro"); setError(""); }}>Crear cuenta</button>
      </div>
      <h1>{modo === "entrar" ? "Entra a tu cuenta" : "Crea tu cuenta"}</h1>
      <form onSubmit={enviar} noValidate>
        {modo === "registro" && (
          <>
            <fieldset style={{ border: 0, padding: 0, margin: "0.5rem 0" }}>
              <legend style={{ fontWeight: 600, marginBottom: "0.4rem" }}>¿Para qué la usarás?</legend>
              <div className="tipo-cuenta">
                <label>
                  <input type="radio" name="tipo" checked={tipo === "cliente"} onChange={() => setTipo("cliente")} />
                  <span>Pedir comida<small>Cuenta de cliente</small></span>
                </label>
                <label>
                  <input type="radio" name="tipo" checked={tipo === "negocio"} onChange={() => setTipo("negocio")} />
                  <span>Vender comida<small>Cuenta de negocio</small></span>
                </label>
              </div>
            </fieldset>
            <div className="campo">
              <label htmlFor="nombre">Tu nombre</label>
              <input id="nombre" type="text" autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={80} />
            </div>
            {tipo === "negocio" && (
              <div className="campo">
                <label htmlFor="negocio">Nombre del negocio</label>
                <input id="negocio" type="text" value={negocio} onChange={(e) => setNegocio(e.target.value)} maxLength={80} />
                <p className="ayuda">Tu negocio será visible para los clientes cuando el equipo FoodLocal lo apruebe.</p>
              </div>
            )}
          </>
        )}
        <div className="campo">
          <label htmlFor="correo">Correo</label>
          <input id="correo" type="email" autoComplete="email" value={correo} onChange={(e) => setCorreo(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor="clave">Contraseña</label>
          <input id="clave" type="password" autoComplete={modo === "entrar" ? "current-password" : "new-password"} value={clave} onChange={(e) => setClave(e.target.value)} />
          {modo === "registro" && <p className="ayuda">Mínimo 6 caracteres.</p>}
        </div>
        {error && <p className="aviso aviso-error" role="alert">{error}</p>}
        {aviso && <p className="aviso aviso-ok" role="status">{aviso}</p>}
        <button type="submit" className="boton boton-principal boton-ancho" disabled={enviando}>
          {enviando ? "Un momento…" : modo === "entrar" ? "Entrar" : "Crear cuenta"}
        </button>
      </form>
    </section>
  );
}
