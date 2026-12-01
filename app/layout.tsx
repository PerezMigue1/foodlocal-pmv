import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import Encabezado from "@/components/Encabezado";
import { VERSION } from "@/lib/config";

export const metadata: Metadata = {
  title: { default: "FoodLocal · Comida local en Huejutla", template: "%s · FoodLocal" },
  description: "Menú del día de los negocios de comida de Huejutla de Reyes. Haz tu pedido y recógelo en el local.",
};

export const viewport: Viewport = { themeColor: "#EA580C", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX">
      <body>
        <Encabezado />
        <main>{children}</main>
        <footer className="pie">
          <p>FoodLocal {VERSION} · Proyecto Integradora, UTHH · Bina 01, Grupo B</p>
          <p>
            <Link href="/privacidad">Aviso de privacidad</Link>
          </p>
        </footer>
      </body>
    </html>
  );
}
