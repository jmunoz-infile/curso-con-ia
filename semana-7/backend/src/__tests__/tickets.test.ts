import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase'
import { signToken } from '@/lib/auth'

// ─── Mocks ───────────────────────────────────────────────────────────────────

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
    rpc: vi.fn(),
  },
}))

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeReq(url: string, init?: RequestInit) {
  return new NextRequest(`http://localhost${url}`, init as ConstructorParameters<typeof NextRequest>[1])
}

/** Genera un JWT firmado con el secreto de test definido en setup.ts */
async function makeToken(rol: 'admin' | 'user' = 'user', sub = 'user-uuid-123') {
  return signToken({ sub, email: 'test@test.com', rol })
}

/**
 * Crea un mock de la cadena de builder de Supabase.
 * Cada método intermedio devuelve `chain` (this); los terminales devuelven la promesa.
 */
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

const USER_SUB = 'user-uuid-123'

const fakeTicket = {
  id: 'ticket-uuid-1',
  numero: 1,
  titulo: 'Diseñar pantalla de login',
  descripcion: null,
  estado: 'por_hacer',
  prioridad: 'alta',
  asignado_a: null,
  asignado_a_usuario: null,
  creado_por: USER_SUB,
  creado_por_usuario: { id: USER_SUB, nombre: 'Test User', email: 'test@test.com' },
  fecha_vcto: null,
  etiquetas: [],
  archivado: false,
  archivado_en: null,
  creado_en: '2026-06-24T10:00:00.000Z',
  actualizado_en: '2026-06-24T10:00:00.000Z',
  version: 1,
}

// ─── GET /api/v1/tickets ─────────────────────────────────────────────────────

describe('GET /api/v1/tickets', () => {
  let getTickets: (req: NextRequest) => Promise<Response>

  beforeEach(async () => {
    vi.clearAllMocks()
    const mod = await import('@/app/api/v1/tickets/route')
    getTickets = mod.GET
  })

  it('Happy path: devuelve array de tickets activos con status 200', async () => {
    // Given — auth válida y Supabase retorna una lista
    const token = await makeToken()
    vi.mocked(supabase.from).mockReturnValue(
      mockFromChain({ data: [fakeTicket], error: null }) as never
    )
    const req = makeReq('/api/v1/tickets', {
      headers: { Authorization: `Bearer ${token}` },
    })

    // When
    const res = await getTickets(req)
    const json = await res.json()

    // Then
    expect(res.status).toBe(200)
    expect(json.error).toBeNull()
    expect(Array.isArray(json.data)).toBe(true)
    expect(json.data[0].id).toBe('ticket-uuid-1')
    expect(json.data[0].archivado).toBe(false)
  })

  it('Error de validación: sin header Authorization devuelve 401 TOKEN_EXPIRED', async () => {
    // Given — request sin token
    const req = makeReq('/api/v1/tickets')

    // When
    const res = await getTickets(req)
    const json = await res.json()

    // Then
    expect(res.status).toBe(401)
    expect(json.error.code).toBe('TOKEN_EXPIRED')
    expect(supabase.from).not.toHaveBeenCalled()
  })

  it('Edge case (Gherkin: fallo de BD): error de Supabase devuelve 500 INTERNAL_ERROR', async () => {
    // Given — auth válida pero la base de datos falla
    const token = await makeToken()
    vi.mocked(supabase.from).mockReturnValue(
      mockFromChain({
        data: null,
        error: { message: 'connection refused', code: '08006', details: null, hint: null },
      }) as never
    )
    const req = makeReq('/api/v1/tickets', {
      headers: { Authorization: `Bearer ${token}` },
    })

    // When
    const res = await getTickets(req)
    const json = await res.json()

    // Then
    expect(res.status).toBe(500)
    expect(json.error.code).toBe('INTERNAL_ERROR')
  })
})

// ─── GET /api/v1/tickets/:id ─────────────────────────────────────────────────

describe('GET /api/v1/tickets/:id', () => {
  let getTicketById: (
    req: NextRequest,
    ctx: { params: Promise<{ id: string }> }
  ) => Promise<Response>

  beforeEach(async () => {
    vi.clearAllMocks()
    const mod = await import('@/app/api/v1/tickets/[id]/route')
    getTicketById = mod.GET
  })

  it('Happy path: ticket existente devuelve 200 con el recurso completo', async () => {
    // Given — ticket encontrado con joins de usuario
    const token = await makeToken()
    vi.mocked(supabase.from).mockReturnValue(
      mockFromChain({ data: fakeTicket, error: null }) as never
    )
    const req = makeReq('/api/v1/tickets/ticket-uuid-1', {
      headers: { Authorization: `Bearer ${token}` },
    })

    // When
    const res = await getTicketById(req, { params: Promise.resolve({ id: 'ticket-uuid-1' }) })
    const json = await res.json()

    // Then
    expect(res.status).toBe(200)
    expect(json.error).toBeNull()
    expect(json.data.id).toBe('ticket-uuid-1')
    expect(json.data.creado_por_usuario).toBeDefined()
  })

  it('Error de validación: sin token devuelve 401 TOKEN_EXPIRED', async () => {
    // Given — request sin Authorization header
    const req = makeReq('/api/v1/tickets/ticket-uuid-1')

    // When
    const res = await getTicketById(req, { params: Promise.resolve({ id: 'ticket-uuid-1' }) })
    const json = await res.json()

    // Then
    expect(res.status).toBe(401)
    expect(json.error.code).toBe('TOKEN_EXPIRED')
  })

  it('Edge case (Gherkin: ticket inexistente): id desconocido devuelve 404 NOT_FOUND', async () => {
    // Given — Supabase no encuentra el ticket (.single() retorna error)
    const token = await makeToken()
    vi.mocked(supabase.from).mockReturnValue(
      mockFromChain({
        data: null,
        error: { message: 'No rows found', code: 'PGRST116', details: null, hint: null },
      }) as never
    )
    const req = makeReq('/api/v1/tickets/id-inexistente', {
      headers: { Authorization: `Bearer ${token}` },
    })

    // When
    const res = await getTicketById(req, {
      params: Promise.resolve({ id: 'id-inexistente' }),
    })
    const json = await res.json()

    // Then
    expect(res.status).toBe(404)
    expect(json.error.code).toBe('NOT_FOUND')
    expect(json.error.message).toContain('id-inexistente')
  })
})

// ─── POST /api/v1/tickets ────────────────────────────────────────────────────

describe('POST /api/v1/tickets', () => {
  let postTicket: (req: NextRequest) => Promise<Response>

  beforeEach(async () => {
    vi.clearAllMocks()
    const mod = await import('@/app/api/v1/tickets/route')
    postTicket = mod.POST
  })

  it('Happy path: payload válido devuelve 201 con ticket creado', async () => {
    // Given — usuario autenticado y Supabase inserta correctamente
    const token = await makeToken('user', USER_SUB)
    const newTicket = { ...fakeTicket, titulo: 'Implementar drag & drop' }
    vi.mocked(supabase.from).mockReturnValue(
      mockFromChain({ data: newTicket, error: null }) as never
    )
    const req = makeReq('/api/v1/tickets', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        titulo: 'Implementar drag & drop',
        prioridad: 'alta',
        etiquetas: ['Feature', 'DnD'],
      }),
    })

    // When
    const res = await postTicket(req)
    const json = await res.json()

    // Then
    expect(res.status).toBe(201)
    expect(json.error).toBeNull()
    expect(json.data.titulo).toBe('Implementar drag & drop')
    expect(json.data.estado).toBe('por_hacer')
  })

  it('Error de validación: título vacío devuelve 422 VALIDATION_ERROR con field=titulo', async () => {
    // Given — payload con titulo que supera el límite de 200 caracteres
    const token = await makeToken()
    const req = makeReq('/api/v1/tickets', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        titulo: 'A'.repeat(201),
      }),
    })

    // When
    const res = await postTicket(req)
    const json = await res.json()

    // Then
    expect(res.status).toBe(422)
    expect(json.error.code).toBe('VALIDATION_ERROR')
    expect(json.error.field).toBe('titulo')
    expect(supabase.from).not.toHaveBeenCalled()
  })

  it('Edge case (Gherkin: límite de etiquetas): más de 5 etiquetas devuelve 422', async () => {
    // Given — array de etiquetas con 6 elementos supera el máximo permitido
    const token = await makeToken()
    const req = makeReq('/api/v1/tickets', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        titulo: 'Ticket válido',
        etiquetas: ['A', 'B', 'C', 'D', 'E', 'F'],
      }),
    })

    // When
    const res = await postTicket(req)
    const json = await res.json()

    // Then
    expect(res.status).toBe(422)
    expect(json.error.code).toBe('VALIDATION_ERROR')
    expect(json.error.field).toBe('etiquetas')
    expect(supabase.from).not.toHaveBeenCalled()
  })
})

// ─── PATCH /api/v1/tickets/:id ───────────────────────────────────────────────

describe('PATCH /api/v1/tickets/:id', () => {
  let patchTicket: (
    req: NextRequest,
    ctx: { params: Promise<{ id: string }> }
  ) => Promise<Response>

  beforeEach(async () => {
    vi.clearAllMocks()
    const mod = await import('@/app/api/v1/tickets/[id]/route')
    patchTicket = mod.PATCH
  })

  it('Happy path: owner actualiza su ticket con version correcta, devuelve 200', async () => {
    // Given — token del owner, ticket encontrado y RPC exitosa
    const token = await makeToken('user', USER_SUB)

    // Primera llamada: fetch del ticket actual (para verificar permisos)
    const currentTicketStub = {
      id: 'ticket-uuid-1',
      version: 1,
      creado_por: USER_SUB,
      asignado_a: null,
      archivado: false,
    }
    const updatedTicket = { ...fakeTicket, estado: 'en_progreso', version: 2 }

    vi.mocked(supabase.from)
      .mockReturnValueOnce(mockFromChain({ data: currentTicketStub, error: null }) as never)
      .mockReturnValueOnce(mockFromChain({ data: updatedTicket, error: null }) as never)
    vi.mocked(supabase.rpc).mockResolvedValue({ data: null, error: null } as never)

    const req = makeReq('/api/v1/tickets/ticket-uuid-1', {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ estado: 'en_progreso', version: 1 }),
    })

    // When
    const res = await patchTicket(req, { params: Promise.resolve({ id: 'ticket-uuid-1' }) })
    const json = await res.json()

    // Then
    expect(res.status).toBe(200)
    expect(json.error).toBeNull()
    expect(json.data.estado).toBe('en_progreso')
    expect(supabase.rpc).toHaveBeenCalledWith('patch_ticket_atomic', expect.objectContaining({
      p_ticket_id: 'ticket-uuid-1',
      p_version: 1,
    }))
  })

  it('Error de validación: falta el campo version devuelve 422 VALIDATION_ERROR', async () => {
    // Given — payload sin version (campo requerido por el schema)
    const token = await makeToken('user', USER_SUB)
    const req = makeReq('/api/v1/tickets/ticket-uuid-1', {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ estado: 'en_progreso' }), // falta version
    })

    // When
    const res = await patchTicket(req, { params: Promise.resolve({ id: 'ticket-uuid-1' }) })
    const json = await res.json()

    // Then
    expect(res.status).toBe(422)
    expect(json.error.code).toBe('VALIDATION_ERROR')
    expect(supabase.rpc).not.toHaveBeenCalled()
  })

  it('Edge case (Gherkin: concurrencia optimista): version desactualizada devuelve 409 CONFLICT', async () => {
    // Given — otro usuario actualizó el ticket antes; la RPC detecta el conflict
    const token = await makeToken('user', USER_SUB)
    const currentTicketStub = {
      id: 'ticket-uuid-1',
      version: 2, // BD ya tiene version 2
      creado_por: USER_SUB,
      asignado_a: null,
      archivado: false,
    }

    vi.mocked(supabase.from).mockReturnValueOnce(
      mockFromChain({ data: currentTicketStub, error: null }) as never
    )
    vi.mocked(supabase.rpc).mockResolvedValue({
      data: null,
      error: { message: 'CONFLICT: version mismatch', code: 'P0001', details: null, hint: null },
    } as never)

    const req = makeReq('/api/v1/tickets/ticket-uuid-1', {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ estado: 'en_progreso', version: 1 }), // versión antigua
    })

    // When
    const res = await patchTicket(req, { params: Promise.resolve({ id: 'ticket-uuid-1' }) })
    const json = await res.json()

    // Then
    expect(res.status).toBe(409)
    expect(json.error.code).toBe('CONFLICT')
    expect(json.error.message).toBe('El ticket fue modificado. Recarga y vuelve a guardar.')
  })
})
