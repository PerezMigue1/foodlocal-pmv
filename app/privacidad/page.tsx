import type { Metadata } from "next";

export const metadata: Metadata = { title: "Aviso de privacidad" };

export default function Privacidad() {
  return (
    <div className="angosto">
      <section className="tarjeta">
        <h1>Aviso de privacidad</h1>
        <p>FoodLocal es un proyecto de la Bina 01, Grupo B, de la asignatura Integradora en la Universidad Tecnológica de la Huasteca Hidalguense. Muestra el menú del día de negocios de comida de Huejutla de Reyes para que puedas armar tu pedido y enviarlo por WhatsApp.</p>

        <h2>Si vas a pedir comida</h2>
        <ul>
          <li>No necesitas cuenta y no te pedimos nombre, teléfono ni correo.</li>
          <li>Tu pedido (platillos, hora de recogida y nota) se arma en tu navegador y viaja en el mensaje que tú envías por WhatsApp. <b>FoodLocal no lo guarda.</b></li>
          <li>Lo que pase en la conversación de WhatsApp queda entre tú y el negocio, bajo las reglas de WhatsApp.</li>
          <li>El pago se hace directamente con el negocio al recoger. FoodLocal no recibe ni guarda datos de pago.</li>
        </ul>

        <h2>Si tienes un negocio</h2>
        <ul>
          <li><b>Cuenta:</b> nombre de la persona responsable, correo y contraseña (la contraseña la guarda cifrada Supabase; nadie del equipo puede verla).</li>
          <li><b>Negocio:</b> nombre, giro, dirección, horario, menú del día y, solo si lo escribes, el WhatsApp donde recibes los pedidos.</li>
          <li><b>Registro de actualizaciones:</b> la fecha y hora en que guardas o confirmas tu oferta. Se usa, de forma agregada, para medir si los menús se mantienen al día (proyecto académico).</li>
        </ul>

        <h2>Quién ve qué</h2>
        <ul>
          <li>Cualquier persona ve los datos públicos de los negocios aprobados: nombre, dirección, horario, menú y WhatsApp.</li>
          <li>Cada negocio solo puede editar su propia información.</li>
          <li>El administrador de FoodLocal revisa y aprueba negocios, puede darlos de baja y corregir su menú.</li>
        </ul>
        <p>No usamos cookies de publicidad ni vendemos datos. Solo usamos las cookies necesarias para mantener la sesión de los negocios y del administrador.</p>

        <h2>Tus derechos</h2>
        <p>Si tienes un negocio registrado, puedes pedir la corrección o eliminación de tu cuenta y tus datos escribiendo al equipo FoodLocal.</p>
        <p className="ayuda">Referencia: Ley Federal de Protección de Datos Personales en Posesión de los Particulares (DOF, 20 de marzo de 2025).</p>
      </section>
    </div>
  );
}
