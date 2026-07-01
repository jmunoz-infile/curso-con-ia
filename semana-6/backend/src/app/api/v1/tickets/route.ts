import type { NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'
import { ok, created, handleError } from '@/lib/response'
import { CreateTicketBodySchema } from '@/schemas/ticket'

// Ambos FKs apuntan a usuarios — PostgREST requiere el nombre de la FK para desambiguar
const TICKET_SELECT = `
  *,
  asignado_a_usuario:usuarios!tickets_asignado_a_fkey(id, nombre, email),
  creado_por_usuario:usuarios!tickets_creado_por_fkey(id, nombre, email)
`

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req)

    const { data, error } = await supabase
      .from('tickets')
      .select(TICKET_SELECT)
      .eq('archivado', false)
      .order('creado_en', { ascending: false })

    if (error) throw error

    return ok(data)
  } catch (err) {
    return handleError(err)
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = CreateTicketBodySchema.parse(await req.json())

    const { data: ticket, error } = await supabase
      .from('tickets')
      .insert({
        titulo: body.titulo,
        descripcion: body.descripcion ?? null,
        prioridad: body.prioridad ?? 'media',
        fecha_vcto: body.fecha_vcto ?? null,
        etiquetas: body.etiquetas ?? [],
        creado_por: user.sub,
        estado: 'por_hacer',
        version: 1,
      })
      .select(TICKET_SELECT)
      .single()

    if (error) throw error

    return created(ticket)
  } catch (err) {
    return handleError(err)
  }
}
