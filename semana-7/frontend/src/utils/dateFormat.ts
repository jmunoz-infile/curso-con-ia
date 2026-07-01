export function formatDate(isoDate: string | null): string {
  if (!isoDate) return '—'
  const d = new Date(isoDate)
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function formatDateTime(isoDate: string): string {
  const d = new Date(isoDate)
  return d.toLocaleString('es-ES', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function isOverdue(isoDate: string | null): boolean {
  if (!isoDate) return false
  return new Date(isoDate) < new Date()
}
