import { useAuthStore } from '../../stores/authStore'
import { useUIStore } from '../../stores/uiStore'
import api from '../../services/api'

export function SettingsPage() {
  const user = useAuthStore((s) => s.user)
  const updateTema = useAuthStore((s) => s.updateTema)
  const addToast = useUIStore((s) => s.addToast)

  const handleToggle = async () => {
    const newTema = user?.tema === 'dark' ? 'light' : 'dark'
    updateTema(newTema)
    try {
      await api.patch('/me', { tema: newTema })
    } catch {
      addToast({ tipo: 'error', mensaje: 'Error al guardar la preferencia de tema' })
    }
  }

  return (
    <div className="max-w-lg">
      <h1 className="text-headline-lg text-on-surface mb-6">Ajustes</h1>
      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm p-6">
        <h2 className="text-headline-md text-on-surface mb-4">Apariencia</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-body-lg text-on-surface font-medium">Modo oscuro</p>
            <p className="text-label-md text-on-surface-variant">Cambia entre tema claro y oscuro</p>
          </div>
          <button
            onClick={handleToggle}
            className={`relative w-12 h-6 rounded-full transition-colors ${user?.tema === 'dark' ? 'bg-primary' : 'bg-outline-variant'}`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${user?.tema === 'dark' ? 'translate-x-6' : 'translate-x-0'}`}
            />
          </button>
        </div>
      </div>
    </div>
  )
}
