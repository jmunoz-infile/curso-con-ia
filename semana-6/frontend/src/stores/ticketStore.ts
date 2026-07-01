import { create } from 'zustand'
import type { Ticket } from '../types'

interface TicketState {
  tickets: Ticket[]
  loading: boolean
  error: string | null
  setTickets: (tickets: Ticket[]) => void
  setLoading: (v: boolean) => void
  setError: (v: string | null) => void
  upsertTicket: (ticket: Ticket) => void
  removeTicket: (id: string) => void
}

export const useTicketStore = create<TicketState>((set) => ({
  tickets: [],
  loading: false,
  error: null,
  setTickets: (tickets) => set({ tickets }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  upsertTicket: (ticket) =>
    set((state) => {
      const idx = state.tickets.findIndex((t) => t.id === ticket.id)
      if (idx === -1) return { tickets: [...state.tickets, ticket] }
      const next = [...state.tickets]
      next[idx] = ticket
      return { tickets: next }
    }),
  removeTicket: (id) =>
    set((state) => ({ tickets: state.tickets.filter((t) => t.id !== id) })),
}))
