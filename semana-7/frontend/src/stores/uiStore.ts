import { create } from 'zustand'
import type { Toast, FilterState, EstadoTicket } from '../types'

interface UIState {
  activeTicketId: string | null
  isCreateModalOpen: boolean
  createModalEstado: EstadoTicket | null
  filters: FilterState
  toasts: Toast[]
  openTicket: (id: string) => void
  closeTicket: () => void
  openCreateModal: (estadoInicial?: EstadoTicket) => void
  closeCreateModal: () => void
  addToast: (toast: Omit<Toast, 'id'>) => void
  removeToast: (id: string) => void
  setFilters: (filters: Partial<FilterState>) => void
  resetFilters: () => void
}

const defaultFilters: FilterState = {
  estado: 'todos',
  prioridad: 'todas',
  asignado_a: 'cualquiera',
  etiqueta: '',
  busqueda: '',
}

export const useUIStore = create<UIState>((set) => ({
  activeTicketId: null,
  isCreateModalOpen: false,
  createModalEstado: null,
  filters: defaultFilters,
  toasts: [],
  openTicket: (id) => set({ activeTicketId: id }),
  closeTicket: () => set({ activeTicketId: null }),
  openCreateModal: (estadoInicial) => set({ isCreateModalOpen: true, createModalEstado: estadoInicial ?? null }),
  closeCreateModal: () => set({ isCreateModalOpen: false, createModalEstado: null }),
  addToast: (toast) => {
    const id = crypto.randomUUID()
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }))
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }))
    }, 5000)
  },
  removeToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
  setFilters: (filters) => set((state) => ({ filters: { ...state.filters, ...filters } })),
  resetFilters: () => set({ filters: defaultFilters }),
}))
