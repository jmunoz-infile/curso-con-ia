import type { NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'
import { ok, apiError, handleError } from '@/lib/response'

const AUDIT_SELECT = `
  id, ticket_id, user_id, campo, valor_anterior, valor_nuevo, creado_en,
  usuario:usuarios!audit_log_user_id_fkey(id, nombre)
`

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ ticketId: string }> }
) {
  try {
    await requireAuth(req)
    const { ticketId } = await params

    // Verificar que el ticket existe
    const { data: ticket, error: ticketError } = await supabase
      .from('tickets')
      .select('id')
      .eq('id', ticketId)
      .single()

    if (ticketError || !ticket) {
      return apiError(404, 'NOT_FOUND', `Ticket con id '${ticketId}' no existe`)
    }

    const { data: entries, error } = await supabase
      .from('audit_log')
      .select(AUDIT_SELECT)
      .eq('ticket_id', ticketId)
      .order('creado_en', { ascending: true })

    if (error) throw error

    return ok(entries)
  } catch (err) {
    return handleError(err)
  }
}
