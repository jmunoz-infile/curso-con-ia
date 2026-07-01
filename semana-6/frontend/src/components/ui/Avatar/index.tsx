import { getInitials } from '../../../utils/initials'

const BG_COLORS = [
  'bg-primary', 'bg-status-progress', 'bg-status-done',
  'bg-status-review', 'bg-priority-low', 'bg-tertiary',
]

function deterministicColor(name: string): string {
  const idx = name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % BG_COLORS.length
  return BG_COLORS[idx]
}

export function Avatar({ nombre, size = 'md' }: { nombre: string; size?: 'sm' | 'md' | 'lg' }) {
  const sizeClasses = { sm: 'w-7 h-7 text-label-sm', md: 'w-9 h-9 text-label-md', lg: 'w-12 h-12 text-body-md' }
  return (
    <div className={`rounded-full flex items-center justify-center text-white font-semibold ${sizeClasses[size]} ${deterministicColor(nombre)}`}>
      {getInitials(nombre)}
    </div>
  )
}
