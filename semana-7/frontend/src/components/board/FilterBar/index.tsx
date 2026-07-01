import { useUIStore } from '../../../stores/uiStore'
import type { EstadoTicket, PrioridadTicket, Usuario } from '../../../types'

const inputClass =
  'rounded border border-outline-variant bg-surface-container-lowest px-3 py-1.5 text-label-md text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'

interface Props {
  users: Usuario[]
}

export function FilterBar({ users }: Props) {
  const { filters, setFilters, resetFilters } = useUIStore()

  return (
    <div className="flex items-center gap-3 flex-wrap mb-4">
      <select
        value={filters.estado}
        onChange={(e) => setFilters({ estado: e.target.value as EstadoTicket | 'todos' })}
        className={inputClass}
      >
        <option value="todos">Todos los estados</option>
        <option value="por_hacer">Por Hacer</option>
        <option value="en_progreso">En Progreso</option>
        <option value="review">Review</option>
        <option value="listo">Listo</option>
      </select>

      <select
        value={filters.prioridad}
        onChange={(e) => setFilters({ prioridad: e.target.value as PrioridadTicket | 'todas' })}
        className={inputClass}
      >
        <option value="todas">Todas las prioridades</option>
        <option value="alta">Alta</option>
        <option value="media">Media</option>
        <option value="baja">Baja</option>
      </select>

      <select
        value={filters.asignado_a}
        onChange={(e) => setFilters({ asignado_a: e.target.value })}
        className={inputClass}
      >
        <option value="cualquiera">Cualquier persona</option>
        {users.map((u) => (
          <option key={u.id} value={u.id}>{u.nombre}</option>
        ))}
      </select>

      <input
        type="text"
        placeholder="Etiqueta..."
        value={filters.etiqueta}
        onChange={(e) => setFilters({ etiqueta: e.target.value })}
        className={inputClass}
      />

      <div className="relative">
        <span
          className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
          style={{ fontSize: '16px' }}
        >
          search
        </span>
        <input
          type="search"
          placeholder="Buscar tickets..."
          value={filters.busqueda}
          onChange={(e) => setFilters({ busqueda: e.target.value })}
          className={`${inputClass} pl-8`}
        />
      </div>

      <button
        onClick={resetFilters}
        className="text-label-md text-on-surface-variant hover:text-primary transition-colors underline"
      >
        Limpiar filtros
      </button>
    </div>
  )
}
