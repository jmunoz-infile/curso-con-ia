export function Spinner({ fullScreen = false }: { fullScreen?: boolean }) {
  const spinner = (
    <div className="w-8 h-8 border-4 border-outline-variant border-t-primary rounded-full animate-spin" />
  )
  if (fullScreen) {
    return <div className="fixed inset-0 flex items-center justify-center bg-surface/80 z-50">{spinner}</div>
  }
  return <div className="flex items-center justify-center p-4">{spinner}</div>
}
