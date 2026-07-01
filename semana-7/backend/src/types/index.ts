export type EstadoTicket = 'por_hacer' | 'en_progreso' | 'review' | 'listo'
export type PrioridadTicket = 'alta' | 'media' | 'baja'
export type Rol = 'admin' | 'user'
export type Tema = 'light' | 'dark'

export interface UsuarioResumen {
  id: string
  nombre: string
  email: string
}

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
  numero: number
  titulo: string
  descripcion: string | null
  estado: EstadoTicket
  prioridad: PrioridadTicket
  asignado_a: string | null
  asignado_a_usuario: UsuarioResumen | null
  creado_por: string
  creado_por_usuario: UsuarioResumen
  fecha_vcto: string | null
  etiquetas: string[]
  archivado: boolean
  archivado_en: string | null
  creado_en: string
  actualizado_en: string
  version: number
}

export interface TokenPayload {
  sub: string
  email: string
  rol: Rol
}

export interface TicketLock {
  ticket_id: string
  user_id: string
  expires_at: string
  usuario: { id: string; nombre: string; email: string }
}

export interface Comentario {
  id: string
  ticket_id: string
  autor_id: string
  cuerpo: string
  creado_en: string
  autor: { id: string; nombre: string }
}

export interface AuditLogEntry {
  id: string
  ticket_id: string
  user_id: string
  campo: string
  valor_anterior: string | null
  valor_nuevo: string | null
  creado_en: string
  usuario: { id: string; nombre: string }
}
