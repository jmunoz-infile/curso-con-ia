import { useState } from 'react'
import type { Ticket, ActualizarTicketPayload, CrearTicketPayload, Usuario, EstadoTicket } from '../../../types'
import { Input } from '../../ui/Input'
import { Select } from '../../ui/Select'
import { Button } from '../../ui/Button'
import { Tag } from '../../ui/Tag'
import { canEdit, canChangeEstado, canAssign } from '../../../utils/permissions'
import { useAuthStore } from '../../../stores/authStore'

interface Props {
  ticket?: Ticket
  users?: Usuario[]
  estadoInicial?: EstadoTicket
  onSubmit: (payload: ActualizarTicketPayload | CrearTicketPayload) => Promise<void>
  onCancel: () => void
  loading?: boolean
}

export function TicketForm({ ticket, users = [], estadoInicial, onSubmit, onCancel, loading }: Props) {
  const user = useAuthStore((s) => s.user)!
  const isEdit = !!ticket
  const canEditFields = !isEdit || canEdit(ticket!, user)
  const canChangeState = !isEdit || canChangeEstado(ticket!, user)
  const canAssignTicket = canAssign(user)

  const [titulo, setTitulo] = useState(ticket?.titulo || '')
  const [descripcion, setDescripcion] = useState(ticket?.descripcion || '')
  const [estado, setEstado] = useState<EstadoTicket>(ticket?.estado || estadoInicial || 'por_hacer')
  const [prioridad, setPrioridad] = useState(ticket?.prioridad || 'media')
  const [asignado, setAsignado] = useState(ticket?.asignado_a || '')
  const [fechaVcto, setFechaVcto] = useState(ticket?.fecha_vcto || '')
  const [etiquetas, setEtiquetas] = useState<string[]>(ticket?.etiquetas || [])
  const [tagInput, setTagInput] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const validate = () => {
    const e: Record<string, string> = {}
    if (!titulo.trim()) e.titulo = 'El título es obligatorio'
    if (titulo.length > 200) e.titulo = 'El título no puede superar los 200 caracteres'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    const payload = isEdit
      ? { titulo, descripcion: descripcion || undefined, estado, prioridad, asignado_a: asignado || null, fecha_vcto: fechaVcto || null, etiquetas, version: ticket!.version }
      : { titulo, descripcion: descripcion || undefined, estado, prioridad, fecha_vcto: fechaVcto || undefined, etiquetas }
    await onSubmit(payload as ActualizarTicketPayload)
  }

  const addTag = () => {
    const t = tagInput.trim()
    if (t && etiquetas.length < 5 && !etiquetas.includes(t)) {
      setEtiquetas([...etiquetas, t])
      setTagInput('')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input
        label="Título"
        value={titulo}
        onChange={(e) => setTitulo(e.target.value)}
        maxLength={200}
        currentLength={titulo.length}
        error={errors.titulo}
        disabled={!canEditFields}
        required
      />
      <div className="flex flex-col gap-1">
        <label className="text-label-md text-on-surface-variant">Descripción</label>
        <textarea
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          disabled={!canEditFields}
          rows={3}
          className="w-full rounded border border-outline-variant px-3 py-2 text-body-md text-on-surface bg-surface-container-lowest outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-50 resize-none"
        />
      </div>
      {isEdit && (
        <Select
          label="Estado"
          value={estado}
          onChange={(e) => setEstado(e.target.value as typeof estado)}
          disabled={!canChangeState}
          options={[
            { value: 'por_hacer', label: 'Por Hacer' },
            { value: 'en_progreso', label: 'En Progreso' },
            { value: 'review', label: 'Review' },
            { value: 'listo', label: 'Listo' },
          ]}
        />
      )}
      <Select
        label="Prioridad"
        value={prioridad}
        onChange={(e) => setPrioridad(e.target.value as typeof prioridad)}
        disabled={!canEditFields}
        options={[
          { value: 'alta', label: 'Alta' },
          { value: 'media', label: 'Media' },
          { value: 'baja', label: 'Baja' },
        ]}
      />
      {canAssignTicket && (
        <Select
          label="Asignado a"
          value={asignado}
          onChange={(e) => setAsignado(e.target.value)}
          options={[
            { value: '', label: 'Sin asignar' },
            ...users.map((u) => ({ value: u.id, label: u.nombre })),
          ]}
        />
      )}
      <div className="flex flex-col gap-1">
        <label className="text-label-md text-on-surface-variant">Fecha de vencimiento</label>
        <input
          type="date"
          value={fechaVcto}
          onChange={(e) => setFechaVcto(e.target.value)}
          disabled={!canEditFields}
          className="rounded border border-outline-variant px-3 py-2 text-body-md text-on-surface bg-surface-container-lowest outline-none focus:border-primary disabled:opacity-50"
        />
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-label-md text-on-surface-variant">Etiquetas ({etiquetas.length}/5)</label>
        <div className="flex flex-wrap gap-1 mb-1">
          {etiquetas.map((tag) => (
            <Tag key={tag} label={tag} onRemove={canEditFields ? () => setEtiquetas(etiquetas.filter((t) => t !== tag)) : undefined} />
          ))}
        </div>
        {canEditFields && etiquetas.length < 5 && (
          <div className="flex gap-2">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag() } }}
              placeholder="Nueva etiqueta..."
              className="flex-1 rounded border border-outline-variant px-3 py-1.5 text-body-md text-on-surface bg-surface-container-lowest outline-none focus:border-primary"
            />
            <Button type="button" variant="secondary" size="sm" onClick={addTag}>Agregar</Button>
          </div>
        )}
        {etiquetas.length >= 5 && <p className="text-label-sm text-on-surface-variant">Límite de 5 etiquetas alcanzado</p>}
      </div>
      <div className="flex gap-3 justify-end pt-2">
        <Button type="button" variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button type="submit" variant="primary" disabled={loading}>
          {loading ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Crear ticket'}
        </Button>
      </div>
    </form>
  )
}
