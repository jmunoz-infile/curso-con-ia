import type { NextRequest } from 'next/server'
import bcrypt from 'bcryptjs'
import { supabase } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'
import { ok, created, apiError, handleError } from '@/lib/response'
import { CreateUserBodySchema } from '@/schemas/user'

const USER_SELECT = 'id, nombre, email, rol, tema, activo, creado_en'

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req)

    const { data, error } = await supabase
      .from('usuarios')
      .select(USER_SELECT)
      .order('creado_en', { ascending: true })

    if (error) throw error

    return ok(data)
  } catch (err) {
    return handleError(err)
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    if (user.rol !== 'admin') {
      return apiError(403, 'FORBIDDEN', 'Solo un admin puede crear usuarios')
    }

    const body = CreateUserBodySchema.parse(await req.json())
    const password_hash = await bcrypt.hash(body.password, 10)

    const { data: created_user, error } = await supabase
      .from('usuarios')
      .insert({
        nombre: body.nombre,
        email: body.email,
        password_hash,
        rol: body.rol,
        tema: 'light',
        activo: true,
      })
      .select(USER_SELECT)
      .single()

    if (error) {
      if (error.code === '23505') {
        return apiError(409, 'CONFLICT', 'El email ya está registrado')
      }
      throw error
    }

    return created(created_user)
  } catch (err) {
    return handleError(err)
  }
}
