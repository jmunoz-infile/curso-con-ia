import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import bcrypt from 'bcryptjs'
import { supabase } from '@/lib/supabase'
import { signToken } from '@/lib/auth'

// ─── Mocks ──────────────────────────────────────────────────────────────────

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
    rpc: vi.fn(),
  },
}))

vi.mock('bcryptjs', () => ({
  default: { compare: vi.fn() },
}))

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeReq(url: string, init?: RequestInit) {
  return new NextRequest(`http://localhost${url}`, init as ConstructorParameters<typeof NextRequest>[1])
}

/** Crea una cadena de builder de Supabase que termina en single() o order() */
function mockFromChain(resolveWith: { data: unknown; error: unknown }) {
  const end = Promise.resolve(resolveWith)
  const chain: Record<string, unknown> = {}
  chain.select = vi.fn().mockImplementation(() => chain)
  chain.eq = vi.fn().mockImplementation(() => chain)
  chain.order = vi.fn().mockReturnValue(end)
  chain.single = vi.fn().mockReturnValue(end)
  chain.insert = vi.fn().mockImplementation(() => chain)
  return chain
}

// ─── Fixtures ────────────────────────────────────────────────────────────────

const fakeUser = {
  id: 'user-uuid-1',
  nombre: 'Ana García',
  email: 'ana@company.com',
  rol: 'admin' as const,
  tema: 'dark' as const,
  activo: true,
  creado_en: '2026-01-15T09:00:00.000Z',
  password_hash: '$2b$10$testhash',
}

// ─── POST /api/v1/auth/login ─────────────────────────────────────────────────

describe('POST /api/v1/auth/login', () => {
  // Importar aquí para que el mock de bcryptjs ya esté activo
  let loginPOST: (req: NextRequest) => Promise<Response>

  beforeEach(async () => {
    vi.clearAllMocks()
    const mod = await import('@/app/api/v1/auth/login/route')
    loginPOST = mod.POST
  })

  it('Happy path: credenciales válidas devuelven 200 con token y perfil sin password_hash', async () => {
    // Given — usuario encontrado en BD y contraseña correcta
    vi.mocked(supabase.from).mockReturnValue(mockFromChain({ data: fakeUser, error: null }) as never)
    vi.mocked(bcrypt.compare).mockResolvedValue(true as never)

    const req = makeReq('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ana@company.com', password: 's3cr3t' }),
    })

    // When
    const res = await loginPOST(req)
    const json = await res.json()

    // Then
    expect(res.status).toBe(200)
    expect(json.error).toBeNull()
    expect(json.data.token).toBeTruthy()
    expect(json.data.user.id).toBe('user-uuid-1')
    expect(json.data.user.email).toBe('ana@company.com')
    expect(json.data.user).not.toHaveProperty('password_hash')
  })

  it('Error de validación: email con formato inválido devuelve 422 VALIDATION_ERROR', async () => {
    // Given — payload con email malformado (falla Zod antes de consultar BD)
    const req = makeReq('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'no-es-un-email', password: 's3cr3t' }),
    })

    // When
    const res = await loginPOST(req)
    const json = await res.json()

    // Then
    expect(res.status).toBe(422)
    expect(json.error.code).toBe('VALIDATION_ERROR')
    expect(json.error.field).toBe('email')
    expect(supabase.from).not.toHaveBeenCalled()
  })

  it('Edge case (Gherkin: cuenta inactiva): activo=false devuelve 403 FORBIDDEN', async () => {
    // Given — usuario existe y contraseña es correcta, pero la cuenta está desactivada
    const inactiveUser = { ...fakeUser, activo: false }
    vi.mocked(supabase.from).mockReturnValue(mockFromChain({ data: inactiveUser, error: null }) as never)
    vi.mocked(bcrypt.compare).mockResolvedValue(true as never)

    const req = makeReq('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ana@company.com', password: 's3cr3t' }),
    })

    // When
    const res = await loginPOST(req)
    const json = await res.json()

    // Then
    expect(res.status).toBe(403)
    expect(json.error.code).toBe('FORBIDDEN')
    expect(json.data).toBeNull()
  })
})

// ─── POST /api/v1/auth/logout ────────────────────────────────────────────────

describe('POST /api/v1/auth/logout', () => {
  let logoutPOST: (req: NextRequest) => Promise<Response>

  beforeEach(async () => {
    vi.clearAllMocks()
    const mod = await import('@/app/api/v1/auth/logout/route')
    logoutPOST = mod.POST
  })

  it('Happy path: token JWT válido devuelve 204 sin body (No Content)', async () => {
    // Given — token firmado con el secreto de test
    const token = await signToken({ sub: 'user-uuid-1', email: 'ana@company.com', rol: 'admin' })
    const req = makeReq('/api/v1/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    })

    // When
    const res = await logoutPOST(req)

    // Then — HTTP 204 No Content: status correcto, sin body que parsear
    expect(res.status).toBe(204)
  })

  it('Error de validación: sin header Authorization devuelve 401 TOKEN_EXPIRED', async () => {
    // Given — request sin ningún header de autenticación
    const req = makeReq('/api/v1/auth/logout', { method: 'POST' })

    // When
    const res = await logoutPOST(req)
    const json = await res.json()

    // Then
    expect(res.status).toBe(401)
    expect(json.error.code).toBe('TOKEN_EXPIRED')
  })

  it('Edge case (Gherkin: token malformado): prefijo distinto de Bearer devuelve 401', async () => {
    // Given — header Authorization presente pero sin el prefijo "Bearer "
    const req = makeReq('/api/v1/auth/logout', {
      method: 'POST',
      headers: { Authorization: 'Token xyz123' },
    })

    // When
    const res = await logoutPOST(req)
    const json = await res.json()

    // Then
    expect(res.status).toBe(401)
    expect(json.error.code).toBe('TOKEN_EXPIRED')
  })
})
