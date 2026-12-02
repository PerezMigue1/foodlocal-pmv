import Link from "next/link";
import { obtenerPerfil } from "@/lib/sesion";
import BotonSalir from "./BotonSalir";

export default async function Encabezado() {
  const perfil = await obtenerPerfil();
  return (
    <header className="encabezado">
      <div className="encabezado-in">
        <div className="marca-bloque">
          <Link href="/" className="marca">
            Food<span>Local</span>
          </Link>
          <p className="lema">Menú del día con pedido por WhatsApp</p>
        </div>
        <nav className="nav" aria-label="Principal">
          <Link href="/">Negocios</Link>
          {perfil && perfil.rol !== "admin" && <Link href="/mis-pedidos">Mis pedidos</Link>}
          {perfil?.rol === "negocio" && <Link href="/panel">Mi negocio</Link>}
          {perfil?.rol === "admin" && <Link href="/admin">Administración</Link>}
          {perfil ? (
            <>
              <span className="quien">{perfil.nombre}</span>
              <BotonSalir />
            </>
          ) : (
            <Link href="/ingresar">Entrar</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
