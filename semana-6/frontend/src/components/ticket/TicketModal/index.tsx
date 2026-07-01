import { useState } from 'react'
import { Modal } from '../../ui/Modal'
import { TicketForm } from '../TicketForm'
import { CommentList } from '../CommentList'
import { CommentForm } from '../CommentForm'
import { StatusBadge, PriorityBadge } from '../../ui/Badge'
import { Button } from '../../ui/Button'
import { useUIStore } from '../../../stores/uiStore'
import { useAuthStore } from '../../../stores/authStore'
import type { Ticket, Usuario, ActualizarTicketPayload } from '../../../types'
import { canEdit, canArchivar } from '../../../utils/permissions'

interface Props {
  ticket: Ticket
  users: Usuario[]
  onUpdate: (id: string, payload: ActualizarTicketPayload) => Promise<unknown>
  onArchive: (id: string, version: number) => Promise<unknown>
}

export function TicketModal({ ticket, users, onUpdate, onArchive }: Props) {
  const closeTicket = useUIStore((s) => s.closeTicket)
  const addToast = useUIStore((s) => s.addToast)
  const user = useAuthStore((s) => s.user)!
  const [loading, setLoading] = useState(false)
  const [isEditing, setIsEditing] = useState(false)

  const handleUpdate = async (payload: ActualizarTicketPayload) => {
    try {
      setLoading(true)
      await onUpdate(ticket.id, payload)
      setIsEditing(false)
      addToast({ tipo: 'success', mensaje: 'Ticket actualizado correctamente' })
    } catch (err: unknown) {
      const error = err as { response?: { status?: number } }
      if (error?.response?.status === 409) {
        addToast({ tipo: 'error', mensaje: 'Alguien más editó este ticket mientras trabajabas. Recarga para ver los cambios y vuelve a guardar.' })
      } else {
        addToast({ tipo: 'error', mensaje: 'Error al guardar los cambios' })
      }
    } finally {
      setLoading(false)
    }
  }

  const handleArchive = async () => {
    try {
      await onArchive(ticket.id, ticket.version)
      closeTicket()
      addToast({ tipo: 'success', mensaje: 'Ticket eliminado correctamente' })
    } catch {
      addToast({ tipo: 'error', mensaje: 'Error al eliminar el ticket' })
    }
  }

  return (
    <Modal open onClose={closeTicket} size="lg">
      <div className="flex flex-col gap-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h2 className="text-headline-md text-on-surface">{ticket.titulo}</h2>
            <div className="flex items-center gap-2">
              <StatusBadge estado={ticket.estado} />
              <PriorityBadge prioridad={ticket.prioridad} />
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {canEdit(ticket, user) && (
              <Button variant="secondary" size="sm" onClick={() => setIsEditing(!isEditing)}>
                <span className="material-symbols-outlined text-base">edit</span>
                {isEditing ? 'Cancelar edición' : 'Editar'}
              </Button>
            )}
            {canArchivar(ticket, user) && (
              <Button variant="ghost" size="sm" onClick={handleArchive} className="text-error hover:bg-error-container">
                <span className="material-symbols-outlined text-base">delete</span>
                Eliminar
              </Button>
            )}
          </div>
        </div>

        {isEditing ? (
          <TicketForm
            ticket={ticket}
            users={users}
            onSubmit={(p) => handleUpdate(p as ActualizarTicketPayload)}
            onCancel={() => setIsEditing(false)}
            loading={loading}
          />
        ) : (
          ticket.descripcion && (
            <p className="text-body-md text-on-surface-variant">{ticket.descripcion}</p>
          )
        )}

        <div className="border-t border-outline-variant pt-4">
          <h3 className="text-label-md text-on-surface-variant uppercase mb-3">Comentarios</h3>
          <CommentList ticketId={ticket.id} />
          <CommentForm ticketId={ticket.id} />
        </div>
      </div>
    </Modal>
  )
}
