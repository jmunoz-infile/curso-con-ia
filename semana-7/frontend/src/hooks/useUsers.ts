import { useState, useEffect } from 'react'
import * as usersService from '../services/users'
import type { Usuario } from '../types'

export function useUsers() {
  const [users, setUsers] = useState<Usuario[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    usersService.getUsers()
      .then(setUsers)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return { users, loading }
}
