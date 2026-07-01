import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { EstadoTicket, ActualizarTicketPayload, CrearTicketPayload } from '../../types'
import { useTickets } from '../../hooks/useTickets'
import { useUsers } from '../../hooks/useUsers'
import { useUIStore } from '../../stores/uiStore'
import { KanbanBoard } from '../../components/board/KanbanBoard'
import { FilterBar } from '../../components/board/FilterBar'
import { TicketModal } from '../../components/ticket/TicketModal'
import { Modal } from '../../components/ui/Modal'
import { TicketForm } from '../../components/ticket/TicketForm'
import { Spinner } from '../../components/ui/Spinner'

export function BoardPage() {
  const { tickets, loading, create, update, archive } = useTickets()
  const { users } = useUsers()
  const {
    activeTicketId,
    openTicket,
    filters,
    isCreateModalOpen,
    createModalEstado,
    closeCreateModal,
    addToast,
  } = useUIStore()
  const [searchParams] = useSearchParams()

  useEffect(() => {
    const ticketParam = searchParams.get('ticket')
    if (ticketParam) openTicket(ticketParam)
  }, [searchParams, openTicket])

  const filteredTickets = tickets.filter((t) => {
    if (t.archivado) return false
    if (filters.estado !== 'todos' && t.estado !== filters.estado) return false
    if (filters.prioridad !== 'todas' && t.prioridad !== filters.prioridad) return false
    if (filters.asignado_a !== 'cualquiera' && t.asignado_a !== filters.asignado_a) return false
    if (filters.etiqueta && !t.etiquetas.includes(filters.etiqueta)) return false
    if (filters.busqueda) {
      const q = filters.busqueda.toLowerCase()
      if (!t.titulo.toLowerCase().includes(q) && !(t.descripcion || '').toLowerCase().includes(q)) return false
    }
    return true
  })

  const activeTicketForModal = tickets.find((t) => t.id === activeTicketId) ?? null

  const handleEstadoChange = async (id: string, estado: EstadoTicket, version: number) => {
    try {
      await update(id, { estado, version })
    } catch (err: unknown) {
      const error = err as { response?: { status?: number } }
      if (error?.response?.status === 409) {
        addToast({
          tipo: 'error',
          mensaje: 'Alguien más editó este ticket mientras trabajabas. Recarga para ver los cambios y vuelve a guardar.',
        })
      } else if (error?.response?.status === 403) {
        addToast({ tipo: 'error', mensaje: 'No tienes permisos para cambiar el estado de este ticket.' })
      }
      throw err
    }
  }

  const handleCreate = async (payload: CrearTicketPayload | ActualizarTicketPayload) => {
    try {
      await create(payload as CrearTicketPayload)
      closeCreateModal()
      addToast({ tipo: 'success', mensaje: 'Ticket creado correctamente' })
    } catch {
      addToast({ tipo: 'error', mensaje: 'Error al crear el ticket' })
    }
  }

  if (loading) return <Spinner fullScreen />

  return (
    <div className="flex flex-col h-full">
      <div className="mb-4">
        <h1 className="text-headline-lg-mobile md:text-headline-lg text-on-surface mb-1">Board</h1>
        <FilterBar users={users} />
      </div>

      <KanbanBoard tickets={filteredTickets} onEstadoChange={handleEstadoChange} />

      {activeTicketForModal && (
        <TicketModal
          ticket={activeTicketForModal}
          users={users}
          onUpdate={update}
          onArchive={archive}
        />
      )}

      <Modal open={isCreateModalOpen} onClose={closeCreateModal} title="Nuevo Ticket" size="md">
        <TicketForm
          users={users}
          estadoInicial={createModalEstado ?? undefined}
          onSubmit={handleCreate}
          onCancel={closeCreateModal}
        />
      </Modal>
    </div>
  )
}
