import { useUIStore } from '../../../stores/uiStore'
import type { Toast as ToastType } from '../../../types'

const toastConfig = {
  info: { bg: 'bg-surface-container-high', icon: 'info', iconColor: 'text-primary' },
  success: { bg: 'bg-status-done/10', icon: 'check_circle', iconColor: 'text-status-done' },
  error: { bg: 'bg-error-container', icon: 'error', iconColor: 'text-error' },
  warning: { bg: 'bg-status-review/10', icon: 'warning', iconColor: 'text-status-review' },
}

function ToastItem({ toast }: { toast: ToastType }) {
  const removeToast = useUIStore((s) => s.removeToast)
  const cfg = toastConfig[toast.tipo]
  return (
    <div className={`flex items-start gap-3 rounded-xl px-4 py-3 shadow-md min-w-72 max-w-sm ${cfg.bg}`}>
      <span className={`material-symbols-outlined mt-0.5 ${cfg.iconColor}`}>{cfg.icon}</span>
      <p className="flex-1 text-body-md text-on-surface">{toast.mensaje}</p>
      <button onClick={() => removeToast(toast.id)} className="text-on-surface-variant hover:text-on-surface">
        <span className="material-symbols-outlined text-sm">close</span>
      </button>
    </div>
  )
}

export function ToastContainer() {
  const toasts = useUIStore((s) => s.toasts)
  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2">
      {toasts.map((t) => <ToastItem key={t.id} toast={t} />)}
    </div>
  )
}
