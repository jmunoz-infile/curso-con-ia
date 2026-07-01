export type Rol = 'admin' | 'user'
export type Tema = 'light' | 'dark'
export type EstadoTicket = 'por_hacer' | 'en_progreso' | 'review' | 'listo'
export type PrioridadTicket = 'alta' | 'media' | 'baja'

export interface Usuario {
  id: string
  nombre: string
  email: string
  rol: Rol
  tema: Tema
  activo: boolean
  creado_en: string
}

export interface Ticket {
  id: string
  titulo: string
  descripcion: string | null
  estado: EstadoTicket
  prioridad: PrioridadTicket
  asignado_a: string | null
  creado_por: string
  fecha_vcto: string | null
  etiquetas: string[]
  archivado: boolean
  archivado_en: string | null
  creado_en: string
  actualizado_en: string
  version: number
  numero?: number
  asignado_a_usuario?: Pick<Usuario, 'id' | 'nombre' | 'email'>
  creado_por_usuario?: Pick<Usuario, 'id' | 'nombre' | 'email'>
}

export interface Comentario {
  id: string
  ticket_id: string
  autor_id: string
  cuerpo: string
  creado_en: string
  autor?: Pick<Usuario, 'id' | 'nombre'>
}

export interface CrearTicketPayload {
  titulo: string
  descripcion?: string
  estado?: EstadoTicket
  prioridad?: PrioridadTicket
  fecha_vcto?: string
  etiquetas?: string[]
}

export interface ActualizarTicketPayload {
  titulo?: string
  descripcion?: string
  estado?: EstadoTicket
  prioridad?: PrioridadTicket
  asignado_a?: string | null
  fecha_vcto?: string | null
  etiquetas?: string[]
  version: number
}

export interface CrearComentarioPayload {
  cuerpo: string
}

export interface FilterState {
  estado: EstadoTicket | 'todos'
  prioridad: PrioridadTicket | 'todas'
  asignado_a: string | 'cualquiera'
  etiqueta: string
  busqueda: string
}

export interface Toast {
  id: string
  tipo: 'info' | 'success' | 'error' | 'warning'
  mensaje: string
}
