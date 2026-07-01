import type { NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'
import { ok, handleError } from '@/lib/response'

const MONTH_FORMATTER = new Intl.DateTimeFormat('es-ES', { month: 'short', year: '2-digit' })

function formatMes(date: Date): string {
  // Produces e.g. "ene 26" — strip trailing period some locales add
  return MONTH_FORMATTER.format(date).replace('.', '')
}

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req)

    const now = new Date()
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1)

    const { data, error } = await supabase
      .from('tickets')
      .select('creado_en')
      .gte('creado_en', sixMonthsAgo.toISOString())

    if (error) throw error

    const result = []
    for (let i = 5; i >= 0; i--) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const total =
        data?.filter((t) => {
          const d = new Date(t.creado_en)
          return (
            d.getFullYear() === monthDate.getFullYear() &&
            d.getMonth() === monthDate.getMonth()
          )
        }).length ?? 0
      result.push({ mes: formatMes(monthDate), total })
    }

    return ok(result)
  } catch (err) {
    return handleError(err)
  }
}
