import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../../stores/authStore'
import { useUIStore } from '../../../stores/uiStore'
import { Avatar } from '../../ui/Avatar'

export function TopNav() {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const setFilters = useUIStore((s) => s.setFilters)
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilters({ busqueda: e.target.value })
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="h-14 bg-surface-container-lowest border-b border-outline-variant flex items-center px-6 gap-4 shrink-0">
      <div className="flex-1 relative">
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">search</span>
        <input
          type="text"
          placeholder="Buscar tickets..."
          onChange={handleSearch}
          className="w-full max-w-sm pl-9 pr-4 py-1.5 text-body-md bg-surface-container rounded border border-outline-variant focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-on-surface"
        />
      </div>
      <button className="relative text-on-surface-variant hover:text-on-surface transition-colors">
        <span className="material-symbols-outlined">notifications</span>
        <span className="absolute -top-1 -right-1 w-2 h-2 bg-error rounded-full" />
      </button>
      <button className="text-on-surface-variant hover:text-on-surface transition-colors">
        <span className="material-symbols-outlined">help</span>
      </button>
      {user && (
        <div className="relative">
          <button onClick={() => setMenuOpen(!menuOpen)} className="flex items-center gap-2">
            <span className="text-label-md text-on-surface hidden sm:block">{user.nombre}</span>
            <Avatar nombre={user.nombre} size="sm" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-10 bg-surface-container-lowest rounded-xl shadow-md border border-outline-variant min-w-48 py-1 z-50">
              <div className="px-4 py-3 border-b border-outline-variant">
                <p className="text-label-md font-medium text-on-surface">{user.nombre}</p>
                <p className="text-label-sm text-on-surface-variant">{user.email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-4 py-2.5 text-body-md text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
              >
                <span className="material-symbols-outlined text-base">logout</span>
                Cerrar sesión
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  )
}
