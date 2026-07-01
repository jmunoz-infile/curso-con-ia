import type { NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'
import { ok, created, noContent, apiError, handleError } from '@/lib/response'

const LOCK_TIMEOUT_MINUTES = 5

// Join con FK auto-nombrada por Postgres
const LOCK_SELECT = `ticket_id, user_id, expires_at,
  usuario:usuarios!ticket_locks_user_id_fkey(id, nombre, email)`

function lockExpiry(): string {
  const d = new Date()
  d.setMinutes(d.getMinutes() + LOCK_TIMEOUT_MINUTES)
  return d.toISOString()
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id } = await params

    // Verificar que el ticket existe
    const { data: ticket, error: ticketError } = await supabase
      .from('tickets')
      .select('id')
      .eq('id', id)
      .single()

    if (ticketError || !ticket) {
      return apiError(404, 'NOT_FOUND', `Ticket con id '${id}' no existe`)
    }

    // Buscar bloqueo activo (expires_at > now)
    const now = new Date().toISOString()
    const { data: activeLock } = await supabase
      .from('ticket_locks')
      .select(LOCK_SELECT)
      .eq('ticket_id', id)
      .gt('expires_at', now)
      .maybeSingle()

    if (activeLock) {
      if (activeLock.user_id === user.sub) {
        // Mismo usuario → renovar
        const { data: renewed, error: renewError } = await supabase
          .from('ticket_locks')
          .update({ expires_at: lockExpiry() })
          .eq('ticket_id', id)
          .select(LOCK_SELECT)
          .single()

        if (renewError) throw renewError
        return ok(renewed)
      }

      // Otro usuario → 409 con datos del bloqueador
      const blocker = activeLock.usuario as unknown as { id: string; nombre: string }
      return apiError(
        409,
        'CONFLICT',
        `El ticket está bloqueado por ${blocker.nombre}`,
        undefined,
        {
          blocker_id:     blocker.id,
          blocker_nombre: blocker.nombre,
          expires_at:     activeLock.expires_at,
        }
      )
    }

    // Sin bloqueo activo → crear (upsert por si hay uno expirado)
    const { data: newLock, error: upsertError } = await supabase
      .from('ticket_locks')
      .upsert({ ticket_id: id, user_id: user.sub, expires_at: lockExpiry() })
      .select(LOCK_SELECT)
      .single()

    if (upsertError) throw upsertError
    return created(newLock)
  } catch (err) {
    return handleError(err)
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id } = await params

    // Buscar bloqueo activo
    const now = new Date().toISOString()
    const { data: activeLock } = await supabase
      .from('ticket_locks')
      .select('ticket_id, user_id, expires_at')
      .eq('ticket_id', id)
      .gt('expires_at', now)
      .maybeSingle()

    if (!activeLock) {
      return apiError(404, 'NOT_FOUND', 'No hay un bloqueo activo sobre este ticket')
    }

    if (activeLock.user_id !== user.sub) {
      return apiError(403, 'FORBIDDEN', 'Solo el propietario del bloqueo puede liberarlo')
    }

    const { error: deleteError } = await supabase
      .from('ticket_locks')
      .delete()
      .eq('ticket_id', id)

    if (deleteError) throw deleteError
    return noContent()
  } catch (err) {
    return handleError(err)
  }
}
