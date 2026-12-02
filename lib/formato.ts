// Funciones puras (sin React ni Supabase). Se prueban con `npm test`.
import type { EstadoPedido } from "./tipos.ts";

export const MAX_NOTA = 140;
export const MAX_CANTIDAD = 10;

// 55 -> "$55"; 12.5 -> "$12.50"
export function formatoPesos(n: number | string): string {
  const centavos = Math.round(Number(n) * 100);
  return "$" + (centavos % 100 === 0 ? String(centavos / 100) : (centavos / 100).toFixed(2));
}

// "14:30:00" -> "14:30"
export function hhmm(hora: string): string {
  return String(hora ?? "").slice(0, 5);
}

// "14:30" -> 870; inválido -> NaN
export function aMinutos(hora: string): number {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(hora ?? "").trim());
  if (!m) return NaN;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  return h > 23 || mi > 59 ? NaN : h * 60 + mi;
}

export function deMinutos(min: number): string {
  return String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0");
}

// Suma en centavos para evitar errores de redondeo.
export function totalCarrito(lineas: { precio: number; cantidad: number }[]): number {
  return lineas.reduce((s, l) => s + Math.round(Number(l.precio) * 100) * l.cantidad, 0) / 100;
}

// Hora sugerida de recogida: 30 minutos después de ahora, redondeada a 5 min,
// dentro del horario. Devuelve null si ya no da tiempo hoy.
export function horaSugerida(abre: string, cierra: string, ahoraMin: number): string | null {
  const a = aMinutos(abre);
  const c = aMinutos(cierra);
  let h = Math.ceil((ahoraMin + 30) / 5) * 5;
  if (h < a) h = a;
  if (h > c) return null;
  return deMinutos(h);
}

// Minutos actuales en la hora de México.
export function minutosAhoraMexico(fecha = new Date()): number {
  const partes = new Intl.DateTimeFormat("es-MX", {
    timeZone: "America/Mexico_City", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(fecha);
  const h = Number(partes.find((p) => p.type === "hour")?.value);
  const m = Number(partes.find((p) => p.type === "minute")?.value);
  return h * 60 + m;
}

export function fechaMexico(iso: string | Date): string {
  return new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", year: "numeric", month: "2-digit", day: "2-digit" })
    .format(new Date(iso));
}

export function fechaHoraMexico(iso: string): string {
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: "America/Mexico_City", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(new Date(iso));
}

// ¿La oferta se actualizó hoy (hora de México)?
export function ofertaDeHoy(actualizadaEn: string | null, ahora = new Date()): boolean {
  return !!actualizadaEn && fechaMexico(actualizadaEn) === fechaMexico(ahora);
}

export const TEXTO_ESTADO: Record<EstadoPedido, string> = {
  recibido: "Recibido",
  preparando: "Preparando",
  listo: "Listo para recoger",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

export const CLASE_ESTADO: Record<EstadoPedido, string> = {
  recibido: "chip chip-info",
  preparando: "chip chip-alerta",
  listo: "chip chip-ok",
  entregado: "chip chip-neutro",
  cancelado: "chip chip-no",
};

// Siguiente paso que el negocio puede marcar.
export function siguienteEstado(e: EstadoPedido): EstadoPedido | null {
  if (e === "recibido") return "preparando";
  if (e === "preparando") return "listo";
  if (e === "listo") return "entregado";
  return null;
}

export function estaCerrado(e: EstadoPedido): boolean {
  return e === "entregado" || e === "cancelado";
}

// Texto del pedido para WhatsApp (mismo formato que la v0.1); el folio se agrega al confirmar.
export function armarMensaje(d: {
  lineas: { nombre: string; precio: number; cantidad: number }[];
  hora: string;
  nota?: string;
  folio?: string;
}): string {
  const partes = ["¡Hola! Pedido desde FoodLocal:"];
  for (const l of d.lineas) partes.push(`• ${l.cantidad}x ${l.nombre} (${formatoPesos(Number(l.precio) * l.cantidad)})`);
  partes.push(`Total: ${formatoPesos(totalCarrito(d.lineas))}`, `Recoger a las ${d.hora}`);
  const nota = String(d.nota ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_NOTA);
  if (nota) partes.push(`Nota: ${nota}`);
  if (d.folio) partes.push(`Folio: ${d.folio}`);
  partes.push("¡Gracias!");
  return partes.join("\n");
}

// Enlace de WhatsApp con el mensaje escrito. Sin número válido, WhatsApp deja elegir el contacto.
export function urlWhatsApp(numero: string | null, texto: string): string {
  return enlaceWhatsApp(numero, texto) ?? "https://wa.me/?text=" + encodeURIComponent(texto);
}

// Enlace simple de WhatsApp para escribirle al negocio (sin integración).
export function enlaceWhatsApp(numero: string | null, texto: string): string | null {
  const d = String(numero ?? "").replace(/\D/g, "");
  if (d.length < 10 || d.length > 15) return null;
  const completo = d.length === 10 ? "52" + d : d;
  return "https://wa.me/" + completo + "?text=" + encodeURIComponent(texto);
}

// Mensaje de error legible a partir de un error de Supabase.
export function mensajeError(e: unknown): string {
  const m = (e as { message?: string })?.message ?? String(e ?? "");
  if (/Invalid login credentials/i.test(m)) return "Correo o contraseña incorrectos.";
  if (/Email not confirmed/i.test(m)) return "Confirma tu correo con el enlace que te enviamos antes de entrar.";
  if (/User already registered/i.test(m)) return "Ya existe una cuenta con ese correo. Inicia sesión.";
  if (/Password should be at least/i.test(m)) return "La contraseña debe tener al menos 6 caracteres.";
  if (/rate limit/i.test(m)) return "Demasiados intentos. Espera un momento e inténtalo de nuevo.";
  if (/duplicate key.*platillo_unico/i.test(m)) return "Ya tienes un platillo con ese nombre.";
  if (/precio_check|precio/i.test(m) && /check/i.test(m)) return "El precio debe ser mayor que 0.";
  if (/horario_valido/i.test(m)) return "La hora de apertura debe ser antes que la de cierre.";
  if (/whatsapp_check/i.test(m)) return "El WhatsApp debe tener de 10 a 15 dígitos.";
  if (/Failed to fetch|NetworkError/i.test(m)) return "Sin conexión. Revisa tu internet e inténtalo de nuevo.";
  if (/permission denied|JWT expired|Auth session missing/i.test(m)) return "Tu sesión se cerró. Vuelve a entrar e inténtalo de nuevo; no se guardó ningún cambio.";
  return m || "Ocurrió un error. Inténtalo de nuevo.";
}
