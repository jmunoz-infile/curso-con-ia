import { loginApi, logoutApi } from '../lib/api'
import type { Usuario } from '../types'

export async function login(email: string, password: string): Promise<{ token: string; user: Usuario }> {
  return loginApi(email, password)
}

export async function logout(): Promise<void> {
  return logoutApi()
}
