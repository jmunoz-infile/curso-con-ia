import { jwtVerify, SignJWT } from 'jose'
import type { NextRequest } from 'next/server'
import type { TokenPayload } from '@/types'

const secret = new TextEncoder().encode(process.env.JWT_SECRET!)

export async function signToken(payload: TokenPayload): Promise<string> {
  return new SignJWT(payload as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('8h')
    .sign(secret)
}

export async function verifyToken(token: string): Promise<TokenPayload> {
  const { payload } = await jwtVerify(token, secret)
  return payload as unknown as TokenPayload
}

export async function requireAuth(req: NextRequest): Promise<TokenPayload> {
  const header = req.headers.get('authorization')
  if (!header?.startsWith('Bearer ')) {
    const err = new Error('Token requerido') as Error & { code: string; status: number }
    err.code = 'TOKEN_EXPIRED'
    err.status = 401
    throw err
  }
  try {
    return await verifyToken(header.slice(7))
  } catch {
    const err = new Error('Token inválido o expirado') as Error & { code: string; status: number }
    err.code = 'TOKEN_EXPIRED'
    err.status = 401
    throw err
  }
}
