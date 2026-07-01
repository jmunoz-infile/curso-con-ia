import { registry, z } from './registry'

export const AuditLogEntrySchema = registry.register(
  'AuditLogEntry',
  z
    .object({
      id: z.string().uuid(),
      ticket_id: z.string().uuid(),
      user_id: z.string().uuid(),
      campo: z.string().openapi({ example: 'estado' }),
      valor_anterior: z.string().nullable().openapi({ example: 'por_hacer' }),
      valor_nuevo: z.string().nullable().openapi({ example: 'en_progreso' }),
      creado_en: z.string().datetime(),
      usuario: z.object({ id: z.string().uuid(), nombre: z.string() }),
    })
    .openapi('AuditLogEntry')
)

registry.registerPath({
  method: 'get',
  path: '/audit/{ticketId}',
  summary: 'Historial de cambios del ticket',
  description: 'Devuelve todos los eventos de audit_log para un ticket, ordenados cronológicamente.',
  tags: ['Audit'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ ticketId: z.string().uuid() }) },
  responses: {
    200: {
      description: 'Lista de entradas de audit',
      content: {
        'application/json': {
          schema: z.object({ data: z.array(AuditLogEntrySchema), error: z.null() }),
        },
      },
    },
    404: { description: 'Ticket no encontrado' },
    401: { description: 'Token inválido o ausente' },
  },
})
