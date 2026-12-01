import type { Metadata } from "next";

export const metadata: Metadata = { title: "Aviso de privacidad" };

export default function Privacidad() {
  return (
    <div className="angosto">
      <section className="tarjeta">
        <h1>Aviso de privacidad</h1>
        <p>FoodLocal es un proyecto de la Bina 01, Grupo B, de la asignatura Integradora en la Universidad Tecnológica de la Huasteca Hidalguense. Conecta a personas de Huejutla de Reyes con negocios de comida locales para pedir y recoger en el local.</p>
        <h2>Qué datos guardamos</h2>
        <ul>
          <li><b>Cuenta:</b> tu nombre, correo y contraseña (la contraseña se guarda cifrada por Supabase; nadie del equipo puede verla).</li>
          <li><b>Pedidos:</b> platillos, total, hora de recogida, nota y estado del pedido.</li>
          <li><b>Negocios:</b> nombre, giro, dirección, horario, menú y, solo si el negocio lo escribe, su WhatsApp.</li>
        </ul>
        <h2>Para qué los usamos</h2>
        <ul>
          <li>Para que el negocio prepare tu pedido y sepa a nombre de quién está.</li>
          <li>Para que veas el estado de tus pedidos.</li>
          <li>Para medir, de forma agregada, si los negocios mantienen su menú actualizado (proyecto académico).</li>
        </ul>
        <h2>Quién los ve</h2>
        <ul>
          <li>Cada negocio solo ve los pedidos que le hicieron y el nombre de quien pidió.</li>
          <li>Cada cliente solo ve sus propios pedidos.</li>
          <li>El administrador de FoodLocal ve la información necesaria para operar el servicio.</li>
        </ul>
        <p>No usamos cookies de publicidad ni vendemos datos. Solo usamos las cookies necesarias para mantener tu sesión.</p>
        <h2>Tus derechos</h2>
        <p>Puedes pedir la corrección o eliminación de tu cuenta y tus datos escribiendo al equipo FoodLocal. El pago se hace directamente con el negocio; FoodLocal no recibe ni guarda datos de pago.</p>
        <p className="ayuda">Referencia: Ley Federal de Protección de Datos Personales en Posesión de los Particulares (DOF, 20 de marzo de 2025).</p>
      </section>
    </div>
  );
}
