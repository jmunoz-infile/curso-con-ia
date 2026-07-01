import api from './api'
import type { Usuario } from '../types'

export async function getUsers(): Promise<Usuario[]> {
  const res = await api.get('/users')
  return res.data.data
}

export async function createUser(payload: {
  nombre: string
  email: string
  rol: string
  password: string
}): Promise<Usuario> {
  const res = await api.post('/users', payload)
  return res.data.data
}

export async function toggleUserActive(id: string, activo: boolean): Promise<Usuario> {
  const res = await api.patch(`/users/${id}`, { activo })
  return res.data.data
}
