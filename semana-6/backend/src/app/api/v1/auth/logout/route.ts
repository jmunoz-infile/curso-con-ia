import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { noContent, handleError } from '@/lib/response'

export async function POST(req: NextRequest) {
  try {
    await requireAuth(req)
    // JWT es stateless — la invalidación real ocurre en el cliente
    return noContent()
  } catch (err) {
    return handleError(err)
  }
}
