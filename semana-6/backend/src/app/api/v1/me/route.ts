import type { NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'
import { ok, handleError } from '@/lib/response'
import { PatchMeBodySchema } from '@/schemas/me'

const USER_SELECT = 'id, nombre, email, rol, tema, activo, creado_en'

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = PatchMeBodySchema.parse(await req.json())

    const { data: updated, error } = await supabase
      .from('usuarios')
      .update({ tema: body.tema })
      .eq('id', user.sub)
      .select(USER_SELECT)
      .single()

    if (error) throw error

    return ok(updated)
  } catch (err) {
    return handleError(err)
  }
}
