import type { NextRequest } from 'next/server'
import bcrypt from 'bcryptjs'
import { supabase } from '@/lib/supabase'
import { signToken } from '@/lib/auth'
import { ok, apiError, handleError } from '@/lib/response'
import { LoginBodySchema } from '@/schemas/auth'

export async function POST(req: NextRequest) {
  try {
    const body = LoginBodySchema.parse(await req.json())

    const { data: user, error } = await supabase
      .from('usuarios')
      .select('id, nombre, email, rol, tema, activo, creado_en, password_hash')
      .eq('email', body.email)
      .single()

    const validPassword =
      user && !error && (await bcrypt.compare(body.password, user.password_hash))

    if (!user || error || !validPassword) {
      return apiError(401, 'INVALID_CREDENTIALS', 'Credenciales incorrectas')
    }

    if (!user.activo) {
      return apiError(403, 'FORBIDDEN', 'Cuenta desactivada')
    }

    const token = await signToken({ sub: user.id, email: user.email, rol: user.rol })

    const { password_hash: _pw, ...userPublic } = user
    return ok({ token, user: userPublic })
  } catch (err) {
    return handleError(err)
  }
}
