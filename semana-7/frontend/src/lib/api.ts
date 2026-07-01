import api from '../services/api'
import type { Ticket, Usuario, CrearTicketPayload, ActualizarTicketPayload } from '../types'

interface Envelope<T> {
  data: T
  error: null
}

// ── Auth ─────────────────────────────────────────────────────────────────────

export async function loginApi(
  email: string,
  password: string,
): Promise<{ token: string; user: Usuario }> {
  const res = await api.post<Envelope<{ token: string; user: Usuario }>>('/auth/login', {
    email,
    password,
  })
  return res.data.data
}

export async function logoutApi(): Promise<void> {
  await api.post('/auth/logout')
}

// ── Tickets ───────────────────────────────────────────────────────────────────

export async function getTicketsApi(): Promise<Ticket[]> {
  const res = await api.get<Envelope<Ticket[]>>('/tickets')
  return res.data.data
}

export async function getTicketApi(id: string): Promise<Ticket> {
  const res = await api.get<Envelope<Ticket>>(`/tickets/${id}`)
  return res.data.data
}

export async function createTicketApi(payload: CrearTicketPayload): Promise<Ticket> {
  const res = await api.post<Envelope<Ticket>>('/tickets', payload)
  return res.data.data
}

type PatchTicketPayload = ActualizarTicketPayload & { archivado?: boolean }

export async function updateTicketApi(id: string, payload: PatchTicketPayload): Promise<Ticket> {
  const res = await api.patch<Envelope<Ticket>>(`/tickets/${id}`, payload)
  return res.data.data
}
