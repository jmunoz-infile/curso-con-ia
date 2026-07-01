import type { NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'
import { ok, apiError, handleError } from '@/lib/response'
import { PatchUserBodySchema } from '@/schemas/user'

const USER_SELECT = 'id, nombre, email, rol, tema, activo, creado_en'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)

    if (user.rol !== 'admin') {
      return apiError(403, 'FORBIDDEN', 'Solo un admin puede modificar usuarios')
    }

    const { id } = await params
    const body = PatchUserBodySchema.parse(await req.json())

    const { data: updated, error } = await supabase
      .from('usuarios')
      .update({ activo: body.activo })
      .eq('id', id)
      .select(USER_SELECT)
      .single()

    if (error || !updated) {
      return apiError(404, 'NOT_FOUND', `Usuario con id '${id}' no existe`)
    }

    return ok(updated)
  } catch (err) {
    return handleError(err)
  }
}
