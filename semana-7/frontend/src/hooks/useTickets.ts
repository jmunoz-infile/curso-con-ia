import { useCallback, useEffect } from 'react'
import * as ticketsService from '../services/tickets'
import type { CrearTicketPayload, ActualizarTicketPayload } from '../types'
import { useTicketStore } from '../stores/ticketStore'

export function useTickets() {
  const { tickets, loading, error, setTickets, setLoading, setError, upsertTicket, removeTicket } =
    useTicketStore()

  const fetchTickets = useCallback(async () => {
    if (tickets.length > 0 && !loading) return
    try {
      setLoading(true)
      const data = await ticketsService.getTickets()
      setTickets(data)
    } catch {
      setError('Error al cargar tickets')
    } finally {
      setLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => { fetchTickets() }, [fetchTickets])

  const create = async (payload: CrearTicketPayload) => {
    const ticket = await ticketsService.createTicket(payload)
    upsertTicket(ticket)
    return ticket
  }

  const update = async (id: string, payload: ActualizarTicketPayload) => {
    const ticket = await ticketsService.updateTicket(id, payload)
    upsertTicket(ticket)
    return ticket
  }

  const archive = async (id: string, version: number) => {
    await ticketsService.deleteTicket(id, version)
    removeTicket(id)
  }

  return { tickets, loading, error, refetch: fetchTickets, create, update, archive }
}
