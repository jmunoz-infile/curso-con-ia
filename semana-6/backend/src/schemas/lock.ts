import { registry, z } from './registry'

const LOCK_TIMEOUT_MINUTES = 5

export const TicketLockSchema = registry.register(
  'TicketLock',
  z
    .object({
      ticket_id: z.string().uuid(),
      user_id: z.string().uuid(),
      expires_at: z.string().datetime(),
      usuario: z.object({ id: z.string().uuid(), nombre: z.string(), email: z.string().email() }),
    })
    .openapi('TicketLock', {
      description: `Bloqueo activo sobre un ticket. Caduca a los ${LOCK_TIMEOUT_MINUTES} minutos.`,
    })
)

const lockSecurity = [{ bearerAuth: [] }]
const lockTags = ['Locks']

registry.registerPath({
  method: 'post',
  path: '/tickets/{id}/lock',
  summary: 'Adquirir / renovar bloqueo',
  description:
    'Crea un bloqueo de 5 minutos sobre el ticket. Si el mismo usuario ya tiene uno activo, lo renueva. Si lo tiene otro usuario, devuelve 409 con datos del bloqueador.',
  tags: lockTags,
  security: lockSecurity,
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: {
      description: 'Bloqueo activo (renovado)',
      content: { 'application/json': { schema: z.object({ data: TicketLockSchema, error: z.null() }) } },
    },
    201: {
      description: 'Bloqueo creado',
      content: { 'application/json': { schema: z.object({ data: TicketLockSchema, error: z.null() }) } },
    },
    404: { description: 'Ticket no encontrado' },
    409: {
      description: 'Ticket bloqueado por otro usuario',
      content: {
        'application/json': {
          schema: z.object({
            data: z.null(),
            error: z.object({
              code: z.literal('CONFLICT'),
              message: z.string(),
              meta: z.object({
                blocker_id: z.string().uuid(),
                blocker_nombre: z.string(),
                expires_at: z.string().datetime(),
              }),
            }),
          }),
        },
      },
    },
    401: { description: 'Token inválido o ausente' },
  },
})

registry.registerPath({
  method: 'delete',
  path: '/tickets/{id}/lock',
  summary: 'Liberar bloqueo',
  description: 'El propietario del bloqueo lo libera. Solo el usuario que adquirió el bloqueo puede borrarlo.',
  tags: lockTags,
  security: lockSecurity,
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    204: { description: 'Bloqueo liberado' },
    403: { description: 'No eres el propietario del bloqueo' },
    404: { description: 'Ticket o bloqueo activo no encontrado' },
    401: { description: 'Token inválido o ausente' },
  },
})
