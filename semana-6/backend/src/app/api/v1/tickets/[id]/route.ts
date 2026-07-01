import type { NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'
import { ok, apiError, handleError } from '@/lib/response'
import { PatchTicketBodySchema } from '@/schemas/ticket'

const TICKET_SELECT = `
  *,
  asignado_a_usuario:usuarios!tickets_asignado_a_fkey(id, nombre, email),
  creado_por_usuario:usuarios!tickets_creado_por_fkey(id, nombre, email)
`

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(req)
    const { id } = await params

    const { data: ticket, error } = await supabase
      .from('tickets')
      .select(TICKET_SELECT)
      .eq('id', id)
      .single()

    if (error || !ticket) {
      return apiError(404, 'NOT_FOUND', `Ticket con id '${id}' no existe`)
    }

    return ok(ticket)
  } catch (err) {
    return handleError(err)
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id } = await params
    const body = PatchTicketBodySchema.parse(await req.json())

    // Fetch para permisos (la versión la verifica la RPC atómicamente)
    const { data: current, error: fetchError } = await supabase
      .from('tickets')
      .select('id, version, creado_por, asignado_a, archivado')
      .eq('id', id)
      .single()

    if (fetchError || !current) {
      return apiError(404, 'NOT_FOUND', `Ticket con id '${id}' no existe`)
    }

    const isAdmin = user.rol === 'admin'
    const isOwner = current.creado_por === user.sub

    if (!isAdmin && !isOwner) {
      return apiError(403, 'FORBIDDEN', 'No tienes permisos para modificar este ticket')
    }
    if (!isAdmin && body.asignado_a !== undefined) {
      return apiError(403, 'FORBIDDEN', 'Solo un admin puede asignar tickets')
    }
    if (!isAdmin && body.archivado === false) {
      return apiError(403, 'FORBIDDEN', 'Solo un admin puede restaurar tickets archivados')
    }

    // archivado_en lo calcula el servidor
    let pArchivadoEn: string | null = null
    let pClearArchivadoEn = false
    if (body.archivado === true && !current.archivado) {
      pArchivadoEn = new Date().toISOString()
    } else if (body.archivado === false) {
      pClearArchivadoEn = true
    }

    // RPC atómica: UPDATE + audit_log si estado cambia, todo en una transacción
    const { error: rpcError } = await supabase.rpc('patch_ticket_atomic', {
      p_ticket_id:          id,
      p_user_id:            user.sub,
      p_version:            body.version,
      p_titulo:             body.titulo ?? null,
      p_descripcion:        body.descripcion !== undefined && body.descripcion !== null ? body.descripcion : null,
      p_clear_descripcion:  body.descripcion === null,
      p_estado:             body.estado ?? null,
      p_prioridad:          body.prioridad ?? null,
      p_asignado_a:         body.asignado_a !== undefined && body.asignado_a !== null ? body.asignado_a : null,
      p_clear_asignado_a:   body.asignado_a === null,
      p_fecha_vcto:         body.fecha_vcto !== undefined && body.fecha_vcto !== null ? body.fecha_vcto : null,
      p_clear_fecha_vcto:   body.fecha_vcto === null,
      p_etiquetas:          body.etiquetas ?? null,
      p_archivado:          body.archivado ?? null,
      p_archivado_en:       pArchivadoEn,
      p_clear_archivado_en: pClearArchivadoEn,
    })

    if (rpcError) {
      if (rpcError.message.startsWith('NOT_FOUND')) {
        return apiError(404, 'NOT_FOUND', `Ticket con id '${id}' no existe`)
      }
      if (rpcError.message.startsWith('CONFLICT')) {
        return apiError(409, 'CONFLICT', 'El ticket fue modificado. Recarga y vuelve a guardar.')
      }
      throw rpcError
    }

    // SELECT con joins para el response (la RPC ya actualizó el ticket)
    const { data: updated, error: selectError } = await supabase
      .from('tickets')
      .select(TICKET_SELECT)
      .eq('id', id)
      .single()

    if (selectError || !updated) throw selectError

    return ok(updated)
  } catch (err) {
    return handleError(err)
  }
}
