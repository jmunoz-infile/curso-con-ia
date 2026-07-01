import type { NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'
import { noContent, apiError, handleError } from '@/lib/response'

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; commentId: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id, commentId } = await params

    const { data: comentario, error: fetchError } = await supabase
      .from('comentarios')
      .select('id, autor_id, ticket_id')
      .eq('id', commentId)
      .eq('ticket_id', id)
      .single()

    if (fetchError || !comentario) {
      return apiError(404, 'NOT_FOUND', `Comentario con id '${commentId}' no existe`)
    }

    if (user.rol !== 'admin' && comentario.autor_id !== user.sub) {
      return apiError(403, 'FORBIDDEN', 'Solo puedes eliminar tus propios comentarios')
    }

    const { error } = await supabase
      .from('comentarios')
      .delete()
      .eq('id', commentId)

    if (error) throw error

    return noContent()
  } catch (err) {
    return handleError(err)
  }
}
