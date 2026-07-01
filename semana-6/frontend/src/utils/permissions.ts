import type { Ticket, Usuario } from '../types'

export function canEdit(ticket: Ticket, user: Usuario): boolean {
  if (user.rol === 'admin') return true
  return ticket.creado_por === user.id
}

export function canChangeEstado(ticket: Ticket, user: Usuario): boolean {
  if (user.rol === 'admin') return true
  return ticket.creado_por === user.id || ticket.asignado_a === user.id
}

export function canAssign(user: Usuario): boolean {
  return user.rol === 'admin'
}

export function canArchivar(ticket: Ticket, user: Usuario): boolean {
  if (user.rol === 'admin') return true
  return ticket.creado_por === user.id
}

export function canDesarchivar(user: Usuario): boolean {
  return user.rol === 'admin'
}

export function canManageUsers(user: Usuario): boolean {
  return user.rol === 'admin'
}
