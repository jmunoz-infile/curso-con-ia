import type { EstadoTicket, PrioridadTicket } from '../../../types'

const estadoConfig: Record<EstadoTicket, { label: string; bg: string; text: string }> = {
  por_hacer: { label: 'Por Hacer', bg: 'bg-status-todo/10', text: 'text-status-todo' },
  en_progreso: { label: 'En Progreso', bg: 'bg-status-progress/10', text: 'text-status-progress' },
  review: { label: 'Review', bg: 'bg-status-review/10', text: 'text-status-review' },
  listo: { label: 'Listo', bg: 'bg-status-done/10', text: 'text-status-done' },
}

const prioridadConfig: Record<PrioridadTicket, { label: string; color: string }> = {
  alta: { label: 'Alta', color: 'bg-priority-high' },
  media: { label: 'Media', color: 'bg-priority-medium' },
  baja: { label: 'Baja', color: 'bg-priority-low' },
}

export function StatusBadge({ estado }: { estado: EstadoTicket }) {
  const cfg = estadoConfig[estado]
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-label-sm uppercase ${cfg.bg} ${cfg.text}`}>
      {cfg.label}
    </span>
  )
}

export function PriorityBadge({ prioridad }: { prioridad: PrioridadTicket }) {
  const cfg = prioridadConfig[prioridad]
  return (
    <span className="inline-flex items-center gap-1.5 text-label-sm text-on-surface-variant uppercase">
      <span className={`w-2 h-2 rounded-full ${cfg.color}`} />
      {cfg.label}
    </span>
  )
}
