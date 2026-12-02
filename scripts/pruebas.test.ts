// Pruebas de las reglas puras (npm test). Las reglas de seguridad y de pedidos
// se prueban en la base de datos (ver README, sección Pruebas).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  aMinutos, armarMensaje, enlaceWhatsApp, urlWhatsApp, estaCerrado, formatoPesos, hhmm, horaSugerida, mensajeError,
  ofertaDeHoy, siguienteEstado, totalCarrito,
} from "../lib/formato.ts";

test("formato de pesos con enteros y centavos", () => {
  assert.equal(formatoPesos(55), "$55");
  assert.equal(formatoPesos("12.5"), "$12.50");
  assert.equal(formatoPesos(0), "$0");
});

test("total del carrito sin error de redondeo", () => {
  assert.equal(totalCarrito([{ precio: 55, cantidad: 2 }, { precio: 15, cantidad: 1 }]), 125);
  assert.equal(totalCarrito([{ precio: 0.1, cantidad: 3 }, { precio: 0.2, cantidad: 3 }]), 0.9);
});

test("horas: conversión y formato", () => {
  assert.equal(aMinutos("14:30"), 870);
  assert.equal(aMinutos("14:30:00"), 870);
  assert.ok(isNaN(aMinutos("25:00")));
  assert.equal(hhmm("09:05:00"), "09:05");
});

test("hora sugerida: 30 min después, redondeada y dentro del horario", () => {
  assert.equal(horaSugerida("11:00", "18:00", aMinutos("12:02")), "12:35");
  assert.equal(horaSugerida("11:00", "18:00", aMinutos("08:00")), "11:00");
  assert.equal(horaSugerida("11:00", "18:00", aMinutos("17:45")), null);
});

test("estados del pedido: avance del negocio y cierre", () => {
  assert.equal(siguienteEstado("recibido"), "preparando");
  assert.equal(siguienteEstado("preparando"), "listo");
  assert.equal(siguienteEstado("listo"), "entregado");
  assert.equal(siguienteEstado("entregado"), null);
  assert.equal(estaCerrado("cancelado"), true);
  assert.equal(estaCerrado("listo"), false);
});

test("menú actualizado hoy según la hora de México", () => {
  const ahora = new Date("2026-12-01T18:00:00Z"); // 12:00 en México
  assert.equal(ofertaDeHoy("2026-12-01T15:00:00Z", ahora), true);
  assert.equal(ofertaDeHoy("2026-12-01T05:00:00Z", ahora), false); // 23:00 del 30 en México
  assert.equal(ofertaDeHoy(null, ahora), false);
});

test("enlace de WhatsApp solo con número válido y lada 52", () => {
  assert.equal(enlaceWhatsApp("771 123 4567", "Hola"), "https://wa.me/527711234567?text=Hola");
  assert.equal(enlaceWhatsApp("123", "Hola"), null);
  assert.equal(enlaceWhatsApp(null, "Hola"), null);
});

test("mensajes de error en español", () => {
  assert.equal(mensajeError({ message: "Invalid login credentials" }), "Correo o contraseña incorrectos.");
  assert.equal(mensajeError({ message: "duplicate key value violates unique constraint \"platillo_unico\"" }), "Ya tienes un platillo con ese nombre.");
  assert.equal(mensajeError({ message: "El negocio no abre hoy. Intenta otro día." }), "El negocio no abre hoy. Intenta otro día.");
  assert.ok(mensajeError({ message: "permission denied for table negocios" }).startsWith("Tu sesión se cerró"));
});

test("mensaje del pedido igual al de la v0.1, con folio al confirmar", () => {
  const lineas = [{ nombre: "Mole rojo", precio: 55, cantidad: 2 }, { nombre: "Agua de horchata", precio: 15, cantidad: 1 }];
  const base = ["¡Hola! Pedido desde FoodLocal:", "• 2x Mole rojo ($110)", "• 1x Agua de horchata ($15)", "Total: $125", "Recoger a las 14:00", "Nota: sin cebolla."];
  assert.equal(armarMensaje({ lineas, hora: "14:00", nota: "  sin \n cebolla. " }), [...base, "¡Gracias!"].join("\n"));
  assert.equal(armarMensaje({ lineas, hora: "14:00", nota: "sin cebolla.", folio: "FL-ABC123" }), [...base, "Folio: FL-ABC123", "¡Gracias!"].join("\n"));
  assert.ok(!armarMensaje({ lineas, hora: "14:00", nota: "   " }).includes("Nota:"));
});

test("enlace para abrir WhatsApp con o sin número del negocio", () => {
  assert.equal(urlWhatsApp(null, "Hola a"), "https://wa.me/?text=Hola%20a");
  assert.equal(urlWhatsApp("7711234567", "Hola"), "https://wa.me/527711234567?text=Hola");
});
