export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
      <span className="material-symbols-outlined text-5xl text-outline">inbox</span>
      <p className="text-headline-md text-on-surface-variant">{title}</p>
      {description && <p className="text-body-md text-on-surface-variant max-w-xs">{description}</p>}
    </div>
  )
}
