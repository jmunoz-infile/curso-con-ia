import { create } from 'zustand'
import type { Usuario, Tema } from '../types'

interface AuthState {
  user: Usuario | null
  token: string | null
  login: (token: string, user: Usuario) => void
  logout: () => void
  updateTema: (tema: Tema) => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: (() => {
    try {
      const u = localStorage.getItem('user')
      return u ? JSON.parse(u) : null
    } catch { return null }
  })(),
  token: localStorage.getItem('token'),
  login: (token, user) => {
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(user))
    if (user.tema === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    set({ token, user })
  },
  logout: () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    document.documentElement.classList.remove('dark')
    set({ token: null, user: null })
  },
  updateTema: (tema) => {
    if (tema === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    set((state) => ({
      user: state.user ? { ...state.user, tema } : null,
    }))
  },
}))
