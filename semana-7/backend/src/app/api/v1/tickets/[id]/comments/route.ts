import type { NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'
import { ok, created, apiError, handleError } from '@/lib/response'
import { CreateCommentBodySchema } from '@/schemas/comment'

const COMMENT_SELECT = '*, autor:usuarios!comentarios_autor_id_fkey(id, nombre)'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(req)
    const { id } = await params

    const { data: ticket, error: ticketError } = await supabase
      .from('tickets')
      .select('id')
      .eq('id', id)
      .single()

    if (ticketError || !ticket) {
      return apiError(404, 'NOT_FOUND', `Ticket con id '${id}' no existe`)
    }

    const { data: comentarios, error } = await supabase
      .from('comentarios')
      .select(COMMENT_SELECT)
      .eq('ticket_id', id)
      .order('creado_en', { ascending: true })

    if (error) throw error

    return ok(comentarios)
  } catch (err) {
    return handleError(err)
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id } = await params
    const body = CreateCommentBodySchema.parse(await req.json())

    const { data: ticket, error: ticketError } = await supabase
      .from('tickets')
      .select('id')
      .eq('id', id)
      .single()

    if (ticketError || !ticket) {
      return apiError(404, 'NOT_FOUND', `Ticket con id '${id}' no existe`)
    }

    const { data: comentario, error } = await supabase
      .from('comentarios')
      .insert({ ticket_id: id, autor_id: user.sub, cuerpo: body.cuerpo })
      .select(COMMENT_SELECT)
      .single()

    if (error) throw error

    return created(comentario)
  } catch (err) {
    return handleError(err)
  }
}
