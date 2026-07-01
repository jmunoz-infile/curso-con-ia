import { useState } from 'react'
import { useUsers } from '../../hooks/useUsers'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import * as usersService from '../../services/users'
import { useUIStore } from '../../stores/uiStore'

export function AdminPage() {
  const { users, loading } = useUsers()
  const addToast = useUIStore((s) => s.addToast)
  const [modalOpen, setModalOpen] = useState(false)
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [rol, setRol] = useState<'admin' | 'user'>('user')
  const [password, setPassword] = useState('')
  const [creating, setCreating] = useState(false)

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setCreating(true)
      await usersService.createUser({ nombre, email, rol, password })
      setModalOpen(false)
      addToast({ tipo: 'success', mensaje: 'Usuario creado correctamente' })
    } catch {
      addToast({ tipo: 'error', mensaje: 'Error al crear el usuario' })
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="max-w-container mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-headline-lg text-on-surface">Gestión de usuarios</h1>
        <Button onClick={() => setModalOpen(true)}>
          <span className="material-symbols-outlined text-base">person_add</span>
          Nuevo usuario
        </Button>
      </div>
      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden shadow-sm">
        <table className="w-full">
          <thead className="bg-surface-container border-b border-outline-variant">
            <tr>
              <th className="text-left px-6 py-3 text-label-md text-on-surface-variant uppercase">Usuario</th>
              <th className="text-left px-6 py-3 text-label-md text-on-surface-variant uppercase">Rol</th>
              <th className="text-left px-6 py-3 text-label-md text-on-surface-variant uppercase">Estado</th>
              <th className="px-6 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {!loading && users.map((u) => (
              <tr key={u.id} className="hover:bg-surface-container-low transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <Avatar nombre={u.nombre} size="sm" />
                    <div>
                      <p className="text-body-md text-on-surface font-medium">{u.nombre}</p>
                      <p className="text-label-sm text-on-surface-variant">{u.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`text-label-sm uppercase rounded-full px-2.5 py-0.5 ${u.rol === 'admin' ? 'bg-primary/10 text-primary' : 'bg-surface-container text-on-surface-variant'}`}>
                    {u.rol}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className={`text-label-sm uppercase rounded-full px-2.5 py-0.5 ${u.activo ? 'bg-status-done/10 text-status-done' : 'bg-error-container text-error'}`}>
                    {u.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <button
                    onClick={() => usersService.toggleUserActive(u.id, !u.activo).then(() => addToast({ tipo: 'success', mensaje: 'Usuario actualizado' })).catch(() => addToast({ tipo: 'error', mensaje: 'Error al actualizar usuario' }))}
                    className="text-label-md text-on-surface-variant hover:text-primary transition-colors"
                  >
                    {u.activo ? 'Desactivar' : 'Activar'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading && <div className="p-8 text-center text-on-surface-variant">Cargando usuarios...</div>}
      </div>
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Nuevo usuario" size="sm">
        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <Input label="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Select
            label="Rol"
            value={rol}
            onChange={(e) => setRol(e.target.value as 'admin' | 'user')}
            options={[{ value: 'user', label: 'User' }, { value: 'admin', label: 'Admin' }]}
          />
          <Input label="Contraseña temporal" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <div className="flex gap-2 justify-end">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={creating}>Crear usuario</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
