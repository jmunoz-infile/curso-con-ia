import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { EstadoTicket, Ticket } from '../../../types'
import { TicketCard } from '../../ticket/TicketCard'
import { EmptyState } from '../../ui/EmptyState'
import { useUIStore } from '../../../stores/uiStore'

interface Props {
  estado: EstadoTicket
  label: string
  tickets: Ticket[]
  color: string
}

export function KanbanColumn({ estado, label, tickets, color }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: estado })
  const openCreateModal = useUIStore((s) => s.openCreateModal)

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-xl min-h-[400px] w-72 shrink-0 transition-colors ${
        isOver ? 'bg-surface-container-high' : 'bg-surface-container-low'
      }`}
    >
      <div className="flex items-center gap-2 px-4 py-3">
        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
        <h3 className="text-headline-md text-on-surface flex-1">{label}</h3>
        <span className="text-label-md text-on-surface-variant bg-surface-container rounded-full px-2 py-0.5">{tickets.length}</span>
        <button
          onClick={() => openCreateModal(estado)}
          className="text-on-surface-variant hover:text-on-surface transition-colors"
        >
          <span className="material-symbols-outlined text-lg">add</span>
        </button>
      </div>
      <SortableContext items={tickets.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col gap-3 px-3 pb-3 flex-1">
          {tickets.length === 0 ? (
            <EmptyState title="Sin tickets" />
          ) : (
            tickets.map((ticket) => (
              <TicketCard key={ticket.id} ticket={ticket} />
            ))
          )}
        </div>
      </SortableContext>
    </div>
  )
}
