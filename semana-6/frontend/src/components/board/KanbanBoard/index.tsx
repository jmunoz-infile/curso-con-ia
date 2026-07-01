import { useState, useOptimistic, startTransition } from 'react'
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  TouchSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core'
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import type { EstadoTicket, Ticket } from '../../../types'
import { KanbanColumn } from '../KanbanColumn'
import { TicketCard } from '../../ticket/TicketCard'

const COLUMNS: { estado: EstadoTicket; label: string; color: string }[] = [
  { estado: 'por_hacer',   label: 'Por Hacer',   color: '#8E8E93' },
  { estado: 'en_progreso', label: 'En Progreso', color: '#007AFF' },
  { estado: 'review',      label: 'Review',      color: '#FFB340' },
  { estado: 'listo',       label: 'Listo',       color: '#34C759' },
]

const COLUMN_STATES = new Set<string>(COLUMNS.map((c) => c.estado))

interface Props {
  tickets: Ticket[]
  onEstadoChange: (id: string, estado: EstadoTicket, version: number) => Promise<void>
}

export function KanbanBoard({ tickets, onEstadoChange }: Props) {
  // useOptimistic: muestra el estado optimista mientras la transición está pendiente.
  // Al completarse sin actualizar el estado real → revierte automáticamente (rollback).
  const [optimisticTickets, addOptimistic] = useOptimistic(
    tickets,
    (prev, { id, estado }: { id: string; estado: EstadoTicket }) =>
      prev.map((t) => (t.id === id ? { ...t, estado } : t)),
  )

  // Estado visual efímero solo durante el drag (column-hover + arrayMove)
  const [dragTickets, setDragTickets] = useState<Ticket[] | null>(null)
  const [activeDragTicket, setActiveDragTicket] = useState<Ticket | null>(null)

  // Lo que se renderiza: visual de drag si está arrastrando, estado optimista si no
  const displayTickets = dragTickets ?? optimisticTickets

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  )

  const handleDragStart = (event: DragStartEvent) => {
    const ticket = optimisticTickets.find((t) => t.id === event.active.id)
    setActiveDragTicket(ticket ?? null)
    // Copia del estado optimista actual como base visual del drag
    setDragTickets([...optimisticTickets])
  }

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const activeId = active.id as string
    const overId = over.id as string

    setDragTickets((prev) => {
      if (!prev) return prev
      const activeTicket = prev.find((t) => t.id === activeId)
      if (!activeTicket) return prev

      const overEstado = COLUMN_STATES.has(overId)
        ? (overId as EstadoTicket)
        : prev.find((t) => t.id === overId)?.estado

      if (!overEstado || activeTicket.estado === overEstado) return prev

      const withNewEstado = prev.map((t) =>
        t.id === activeId ? { ...t, estado: overEstado } : t,
      )

      const fromIndex = withNewEstado.findIndex((t) => t.id === activeId)
      const toIndex = withNewEstado.findIndex((t) => t.id === overId)
      if (toIndex === -1) return withNewEstado
      return arrayMove(withNewEstado, fromIndex, toIndex)
    })
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    setActiveDragTicket(null)

    const draggingTicket = dragTickets?.find((t) => t.id === active.id)
    const originalTicket = tickets.find((t) => t.id === active.id)
    setDragTickets(null)

    if (!over || !draggingTicket || !originalTicket) return
    if (active.id === over.id) return

    // Reordenamiento dentro de la misma columna: puramente visual, sin API
    if (draggingTicket.estado === originalTicket.estado) return

    // Cambio de columna: actualización optimista + llamada al servidor
    const newEstado = draggingTicket.estado

    startTransition(async () => {
      // Muestra el nuevo estado inmediatamente mientras la API responde
      addOptimistic({ id: originalTicket.id, estado: newEstado })
      try {
        await onEstadoChange(originalTicket.id, newEstado, originalTicket.version)
        // Éxito: el store actualiza tickets → useOptimistic se sincroniza con el real
      } catch {
        // Error/409: el store NO cambia → useOptimistic revierte al estado anterior
        // El toast de error lo maneja BoardPage.handleEstadoChange
      }
    })
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-4 flex-1">
        {COLUMNS.map(({ estado, label, color }) => (
          <KanbanColumn
            key={estado}
            estado={estado}
            label={label}
            color={color}
            tickets={displayTickets.filter((t) => t.estado === estado)}
          />
        ))}
      </div>
      <DragOverlay>
        {activeDragTicket && (
          <TicketCard ticket={activeDragTicket} isDragOverlay />
        )}
      </DragOverlay>
    </DndContext>
  )
}
