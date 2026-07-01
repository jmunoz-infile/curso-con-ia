import { getTicketsApi, getTicketApi, createTicketApi, updateTicketApi } from '../lib/api'
import type { Ticket, CrearTicketPayload, ActualizarTicketPayload } from '../types'

export async function getTickets(): Promise<Ticket[]> {
  return getTicketsApi()
}

export async function getTicket(id: string): Promise<Ticket> {
  return getTicketApi(id)
}

export async function createTicket(payload: CrearTicketPayload): Promise<Ticket> {
  return createTicketApi(payload)
}

export async function updateTicket(id: string, payload: ActualizarTicketPayload): Promise<Ticket> {
  return updateTicketApi(id, payload)
}

export async function deleteTicket(id: string, version: number): Promise<void> {
  await updateTicketApi(id, { archivado: true, version })
}
