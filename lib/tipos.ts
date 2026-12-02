export type Rol = "cliente" | "negocio" | "admin";
export type EstadoPedido = "recibido" | "preparando" | "listo" | "entregado" | "cancelado";
export type EstadoNegocio = "pendiente" | "aprobado" | "suspendido";

export interface Perfil {
  id: string;
  rol: Rol;
  nombre: string;
  telefono: string | null;
}

export interface Negocio {
  id: string;
  propietario_id: string;
  nombre: string;
  giro: string;
  direccion: string;
  dias: string;
  abre: string; // "HH:MM:SS"
  cierra: string;
  whatsapp: string | null;
  abierto_hoy: boolean;
  estado: EstadoNegocio;
  demo: boolean;
  oferta_actualizada_en: string | null;
  creado_en: string;
}

export interface Platillo {
  id: string;
  negocio_id: string;
  nombre: string;
  descripcion: string;
  precio: number;
  disponible: boolean;
  creado_en?: string;
}

export interface DetallePedido {
  id: number;
  nombre: string;
  precio: number;
  cantidad: number;
}

export interface Pedido {
  id: string;
  folio: string;
  negocio_id: string;
  cliente_id: string;
  hora_recogida: string;
  nota: string;
  total: number;
  estado: EstadoPedido;
  creado_en: string;
  actualizado_en: string;
}
