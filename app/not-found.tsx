import Link from "next/link";

export default function NoEncontrado() {
  return (
    <div className="angosto tarjeta">
      <h1>No encontramos esa página</h1>
      <p className="vacio">Puede que el negocio ya no esté publicado o que el enlace esté incompleto.</p>
      <Link href="/" className="boton boton-principal">Ver negocios</Link>
    </div>
  );
}
