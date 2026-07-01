import { NextResponse } from 'next/server'
import { generateSpec } from '@/schemas/registry'

// Importar schemas para registrarlos en el registry antes de generar
import '@/schemas/common'
import '@/schemas/auth'
import '@/schemas/ticket'
import '@/schemas/lock'
import '@/schemas/audit'
import '@/schemas/comment'
import '@/schemas/user'
import '@/schemas/metrics'
import '@/schemas/me'

export function GET() {
  const spec = generateSpec()
  return NextResponse.json(spec)
}
