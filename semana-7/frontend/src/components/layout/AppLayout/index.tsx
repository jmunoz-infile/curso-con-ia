import { Outlet } from 'react-router-dom'
import { SideNav } from '../SideNav'
import { TopNav } from '../TopNav'
import { ToastContainer } from '../../ui/Toast'

export function AppLayout() {
  return (
    <div className="flex h-screen bg-surface overflow-hidden">
      <SideNav />
      <div className="flex flex-col flex-1 min-w-0">
        <TopNav />
        <main className="flex-1 overflow-auto p-6">
          <Outlet />
        </main>
      </div>
      <ToastContainer />
    </div>
  )
}
