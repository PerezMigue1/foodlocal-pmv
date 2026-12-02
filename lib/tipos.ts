export type Rol = "negocio" | "admin";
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
