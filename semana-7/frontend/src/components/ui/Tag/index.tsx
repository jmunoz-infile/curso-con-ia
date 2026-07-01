export function Tag({ label, onRemove }: { label: string; onRemove?: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-surface-container px-2.5 py-0.5 text-label-sm text-on-surface-variant">
      {label}
      {onRemove && (
        <button onClick={onRemove} className="hover:text-on-surface transition-colors leading-none">
          <span className="material-symbols-outlined text-sm">close</span>
        </button>
      )}
    </span>
  )
}
