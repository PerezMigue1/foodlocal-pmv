import AccionNegocio from "./AccionNegocio";
import type { EstadoNegocio } from "@/lib/tipos";

// Aprobar (pendiente), dar de baja (aprobado) o reactivar (suspendido).
export default function AccionesEstadoNegocio({ id, nombre, estado }: { id: string; nombre: string; estado: EstadoNegocio }) {
  if (estado === "pendiente") {
    return <AccionNegocio negocioId={id} estado="aprobado" texto="Aprobar" clase="boton boton-principal" />;
  }
  if (estado === "suspendido") {
    return <AccionNegocio negocioId={id} estado="aprobado" texto="Reactivar" clase="boton boton-principal" confirmar={`¿Reactivar ${nombre}? Volverá a verse para los clientes.`} />;
  }
  return (
    <AccionNegocio
      negocioId={id}
      estado="suspendido"
      texto="Dar de baja"
      clase="boton boton-peligro"
      confirmar={`¿Dar de baja ${nombre}? Dejará de verse para los clientes y no recibirá pedidos. Puedes reactivarlo después.`}
    />
  );
}
