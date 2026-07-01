import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Ticket } from '../../../types'
import { PriorityBadge } from '../../ui/Badge'
import { Avatar } from '../../ui/Avatar'
import { Tag } from '../../ui/Tag'
import { formatDate, isOverdue } from '../../../utils/dateFormat'
import { useUIStore } from '../../../stores/uiStore'

interface Props {
  ticket: Ticket
  isDragOverlay?: boolean
}

export function TicketCard({ ticket, isDragOverlay = false }: Props) {
  const openTicket = useUIStore((s) => s.openTicket)
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: ticket.id })

  const style = isDragOverlay ? {} : {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={isDragOverlay ? undefined : setNodeRef}
      style={style}
      {...(isDragOverlay ? {} : attributes)}
      {...(isDragOverlay ? {} : listeners)}
      onClick={isDragOverlay ? undefined : () => openTicket(ticket.id)}
      className={`bg-surface-container-lowest rounded border border-outline-variant p-4
        shadow-sm transition-all select-none
        ${isDragOverlay
          ? 'shadow-lg rotate-1 cursor-grabbing scale-[1.03]'
          : `cursor-pointer hover:shadow-md hover:border-primary/30
             ${isDragging ? 'opacity-30 scale-95' : ''}`
        }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <PriorityBadge prioridad={ticket.prioridad} />
        {ticket.numero !== undefined && (
          <span className="text-label-sm text-on-surface-variant shrink-0">
            #MJ-{ticket.numero}
          </span>
        )}
      </div>
      <p className="text-body-md font-semibold text-on-surface line-clamp-2">{ticket.titulo}</p>
      {ticket.descripcion && (
        <p className="text-body-md text-on-surface-variant line-clamp-2 mt-1">{ticket.descripcion}</p>
      )}
      {ticket.etiquetas.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {ticket.etiquetas.slice(0, 3).map((tag) => <Tag key={tag} label={tag} />)}
          {ticket.etiquetas.length > 3 && <Tag label={`+${ticket.etiquetas.length - 3}`} />}
        </div>
      )}
      <div className="border-t border-outline-variant mt-3 pt-3 flex items-center justify-between">
        {ticket.asignado_a_usuario ? (
          <Avatar nombre={ticket.asignado_a_usuario.nombre} size="sm" />
        ) : (
          <span className="text-label-sm text-on-surface-variant">Sin asignar</span>
        )}
        {ticket.fecha_vcto && (
          <span className={`flex items-center gap-1 text-label-sm ${isOverdue(ticket.fecha_vcto) ? 'text-error' : 'text-on-surface-variant'}`}>
            <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>calendar_today</span>
            {formatDate(ticket.fecha_vcto)}
          </span>
        )}
      </div>
    </div>
  )
}
