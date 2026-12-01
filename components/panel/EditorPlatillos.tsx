"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatoPesos, mensajeError } from "@/lib/formato";
import type { Platillo } from "@/lib/tipos";

interface Borrador { nombre: string; precio: string; descripcion: string; disponible: boolean }

function validar(b: Borrador): string {
  if (b.nombre.trim().length < 1) return "Escribe el nombre del platillo.";
  const p = Number(b.precio);
  if (!b.precio.trim() || !isFinite(p) || p <= 0) return "El precio debe ser mayor que 0.";
  if (p > 99999) return "El precio es demasiado alto.";
  if (b.descripcion.length > 200) return "La descripción debe tener máximo 200 caracteres.";
  return "";
}

function Formulario({
  inicial, textoBoton, onGuardar, onCancelar,
}: { inicial: Borrador; textoBoton: string; onGuardar: (b: Borrador) => Promise<string>; onCancelar?: () => void }) {
  const [b, setB] = useState(inicial);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const v = validar(b);
    if (v) return setError(v);
    setOcupado(true);
    const err = await onGuardar({ ...b, nombre: b.nombre.trim().replace(/\s+/g, " "), descripcion: b.descripcion.trim() });
    setOcupado(false);
    setError(err);
    if (!err && !onCancelar) setB({ nombre: "", precio: "", descripcion: "", disponible: true });
  }
  return (
    <form className="editor" onSubmit={enviar} noValidate>
      <div className="fila">
        <div className="campo"><label>Nombre<input type="text" value={b.nombre} maxLength={80} onChange={(e) => setB({ ...b, nombre: e.target.value })} /></label></div>
        <div className="campo"><label>Precio ($)<input type="number" inputMode="decimal" min="0" step="0.5" value={b.precio} onChange={(e) => setB({ ...b, precio: e.target.value })} /></label></div>
      </div>
      <div className="campo"><label>Descripción (opcional)<input type="text" value={b.descripcion} maxLength={200} onChange={(e) => setB({ ...b, descripcion: e.target.value })} /></label></div>
      <label className="casilla"><input type="checkbox" checked={b.disponible} onChange={(e) => setB({ ...b, disponible: e.target.checked })} /> Disponible</label>
      {error && <p className="aviso aviso-error" role="alert">{error}</p>}
      <div className="acciones">
        <button type="submit" className="boton boton-principal" disabled={ocupado}>{ocupado ? "Guardando…" : textoBoton}</button>
        {onCancelar && <button type="button" className="boton boton-sec" onClick={onCancelar}>Cancelar</button>}
      </div>
    </form>
  );
}

export default function EditorPlatillos({ negocioId, platillos }: { negocioId: string; platillos: Platillo[] }) {
  const router = useRouter();
  const supabase = createClient();
  const [editando, setEditando] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function crear(b: Borrador) {
    const { error } = await supabase.from("platillos").insert({
      negocio_id: negocioId, nombre: b.nombre, precio: Number(b.precio), descripcion: b.descripcion, disponible: b.disponible,
    });
    if (error) return mensajeError(error);
    router.refresh();
    return "";
  }

  async function actualizar(id: string, b: Borrador) {
    const { error } = await supabase.from("platillos").update({
      nombre: b.nombre, precio: Number(b.precio), descripcion: b.descripcion, disponible: b.disponible,
    }).eq("id", id);
    if (error) return mensajeError(error);
    setEditando(null);
    router.refresh();
    return "";
  }

  async function accion(id: string, fn: () => PromiseLike<{ error: unknown }>) {
    setOcupado(id);
    setError("");
    const { error } = await fn();
    setOcupado(null);
    if (error) return setError(mensajeError(error));
    router.refresh();
  }

  return (
    <section className="tarjeta">
      {platillos.length === 0 && <p className="vacio">Agrega tu primer platillo para que los clientes puedan pedir.</p>}
      {error && <p className="aviso aviso-error" role="alert">{error}</p>}
      <ul className="lineas">
        {platillos.map((p) =>
          editando === p.id ? (
            <li key={p.id}>
              <Formulario
                inicial={{ nombre: p.nombre, precio: String(p.precio), descripcion: p.descripcion, disponible: p.disponible }}
                textoBoton="Guardar cambios"
                onGuardar={(b) => actualizar(p.id, b)}
                onCancelar={() => setEditando(null)}
              />
            </li>
          ) : (
            <li key={p.id} className="linea" style={{ flexWrap: "wrap" }}>
              <span className="linea-nombre">
                <b>{p.nombre}</b> · {formatoPesos(p.precio)}
                <span className={"chip " + (p.disponible ? "chip-ok" : "chip-no")} style={{ marginLeft: "0.4rem" }}>{p.disponible ? "Disponible" : "Agotado"}</span>
              </span>
              <span className="acciones" style={{ marginTop: 0 }}>
                <button type="button" className="boton boton-sec" disabled={ocupado === p.id}
                  onClick={() => accion(p.id, () => supabase.from("platillos").update({ disponible: !p.disponible }).eq("id", p.id))}>
                  {p.disponible ? "Marcar agotado" : "Marcar disponible"}
                </button>
                <button type="button" className="boton boton-sec" onClick={() => setEditando(p.id)}>Editar</button>
                <button type="button" className="boton boton-peligro" disabled={ocupado === p.id}
                  onClick={() => { if (window.confirm(`¿Quitar «${p.nombre}» del menú?`)) accion(p.id, () => supabase.from("platillos").delete().eq("id", p.id)); }}>
                  Quitar
                </button>
              </span>
            </li>
          ),
        )}
      </ul>
      <h3 style={{ marginTop: "1rem" }}>Agregar platillo</h3>
      <Formulario inicial={{ nombre: "", precio: "", descripcion: "", disponible: true }} textoBoton="Agregar platillo" onGuardar={crear} />
    </section>
  );
}
