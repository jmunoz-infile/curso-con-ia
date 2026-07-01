import type { NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'
import { ok, handleError } from '@/lib/response'
import type { EstadoTicket } from '@/types'

const ESTADOS: EstadoTicket[] = ['por_hacer', 'en_progreso', 'review', 'listo']

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req)

    const { data, error } = await supabase
      .from('tickets')
      .select('estado')
      .eq('archivado', false)

    if (error) throw error

    const result = ESTADOS.map((estado) => ({
      estado,
      total: data?.filter((t) => t.estado === estado).length ?? 0,
    }))

    return ok(result)
  } catch (err) {
    return handleError(err)
  }
}
