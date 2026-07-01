import { NextResponse } from 'next/server'
import { ZodError } from 'zod'

export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'INVALID_CREDENTIALS'
  | 'TOKEN_EXPIRED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'VALIDATION_ERROR'
  | 'INTERNAL_ERROR'

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data, error: null }, { status })
}

export function created<T>(data: T) {
  return NextResponse.json({ data, error: null }, { status: 201 })
}

export function noContent() {
  // HTTP 204 No Content no puede tener body; NextResponse.json() con 204 viola el spec
  return new NextResponse(null, { status: 204 })
}

export function apiError(
  status: number,
  code: ApiErrorCode,
  message: string,
  field?: string,
  meta?: Record<string, unknown>
) {
  return NextResponse.json(
    {
      data: null,
      error: {
        code,
        message,
        ...(field != null ? { field } : {}),
        ...(meta != null ? { meta } : {}),
      },
    },
    { status }
  )
}

export function handleError(err: unknown): ReturnType<typeof apiError> {
  if (err instanceof ZodError) {
    const first = err.errors[0]
    return apiError(422, 'VALIDATION_ERROR', first.message, first.path[0]?.toString())
  }

  if (err && typeof err === 'object' && 'code' in err && 'status' in err) {
    const e = err as { code: ApiErrorCode; status: number; message: string }
    return apiError(e.status, e.code, e.message)
  }

  console.error('[INTERNAL_ERROR]', err)
  return apiError(500, 'INTERNAL_ERROR', 'Error inesperado del servidor')
}
