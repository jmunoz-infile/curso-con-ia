import { NavLink } from 'react-router-dom'
import { useAuthStore } from '../../../stores/authStore'
import { useUIStore } from '../../../stores/uiStore'
import { Avatar } from '../../ui/Avatar'
import { Button } from '../../ui/Button'

const navItems = [
  { to: '/board', icon: 'view_kanban', label: 'Board' },
  { to: '/dashboard', icon: 'bar_chart', label: 'Dashboard' },
  { to: '/settings', icon: 'settings', label: 'Ajustes' },
]

export function SideNav() {
  const user = useAuthStore((s) => s.user)
  const openCreateModal = useUIStore((s) => s.openCreateModal)

  return (
    <nav className="w-64 bg-surface-container-lowest border-r border-outline-variant flex flex-col h-full shrink-0">
      <div className="px-6 py-5 border-b border-outline-variant flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shrink-0">
          <span className="text-on-primary text-sm font-bold">MJ</span>
        </div>
        <div>
          <p className="text-headline-md text-on-surface leading-tight">Mini Jira</p>
          <p className="text-label-sm text-on-surface-variant">Internal Tool</p>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto py-4 px-3 flex flex-col gap-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded text-body-md transition-colors ${
                isActive
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              }`
            }
          >
            <span className="material-symbols-outlined text-xl">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
        {user?.rol === 'admin' && (
          <NavLink
            to="/admin"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded text-body-md transition-colors ${
                isActive
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              }`
            }
          >
            <span className="material-symbols-outlined text-xl">manage_accounts</span>
            Admin
          </NavLink>
        )}
      </div>
      {user && (
        <div className="border-t border-outline-variant px-4 py-4 flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Avatar nombre={user.nombre} size="sm" />
            <div className="flex-1 min-w-0">
              <p className="text-label-md text-on-surface truncate font-medium">{user.nombre}</p>
              <p className="text-label-sm text-on-surface-variant capitalize">{user.rol}</p>
            </div>
          </div>
          <Button variant="primary" size="sm" className="w-full justify-center" onClick={() => openCreateModal()}>
            <span className="material-symbols-outlined text-base">add</span>
            Crear Ticket
          </Button>
        </div>
      )}
    </nav>
  )
}
