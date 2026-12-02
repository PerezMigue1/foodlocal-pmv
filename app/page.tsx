import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { hhmm, ofertaDeHoy } from "@/lib/formato";
import type { Negocio } from "@/lib/tipos";

export const dynamic = "force-dynamic";

type NegocioLista = Negocio & { platillos: { disponible: boolean }[] };

export default async function Inicio() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("negocios")
    .select("*, platillos(disponible)")
    .eq("estado", "aprobado")
    .order("demo").order("nombre");
  const negocios = (data ?? []) as NegocioLista[];

  return (
    <>
      <section className="portada">
        <h1>Comida local de Huejutla, lista para recoger</h1>
        <p>Mira el menú del día de cada negocio, arma tu pedido y pásalo a recoger a la hora que elijas. Pagas en el local.</p>
      </section>

      {error && <p className="aviso aviso-error">No se pudieron cargar los negocios. Recarga la página.</p>}

      {!error && negocios.length === 0 && (
        <div className="tarjeta">
          <h2>Todavía no hay negocios publicados</h2>
          <p className="vacio">¿Tienes un negocio de comida? <Link href="/ingresar?modo=registro&tipo=negocio">Regístralo aquí</Link> y publícalo en cuanto lo aprobemos.</p>
        </div>
      )}

      <ul className="negocios">
        {negocios.map((n) => {
          const disponibles = n.platillos.filter((p) => p.disponible).length;
          const hoy = ofertaDeHoy(n.oferta_actualizada_en);
          return (
            <li key={n.id}>
              <Link href={`/negocio/${n.id}`} className="tarjeta negocio">
                <h2>{n.nombre}</h2>
                {n.giro && <p className="giro">{n.giro}</p>}
                <div>
                  {n.demo ? (
                    <span className="chip chip-demo">Oferta de demostración</span>
                  ) : !n.abierto_hoy ? (
                    <span className="chip chip-no">Hoy no abre</span>
                  ) : hoy ? (
                    <span className="chip chip-ok">Menú actualizado hoy</span>
                  ) : (
                    <span className="chip chip-alerta">Menú sin confirmar hoy</span>
                  )}
                </div>
                <p className="dato">{n.dias}, de {hhmm(n.abre)} a {hhmm(n.cierra)} h</p>
                <p className="dato">{disponibles} de {n.platillos.length} platillos disponibles</p>
                <span className="boton boton-principal">Ver menú</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
