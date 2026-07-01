import { registry, z } from './registry'
import { UsuarioResumenSchema } from './common'

export const TicketSchema = registry.register(
  'Ticket',
  z
    .object({
      id: z.string().uuid(),
      numero: z.number().int().positive(),
      titulo: z.string().max(200),
      descripcion: z.string().nullable(),
      estado: z.enum(['por_hacer', 'en_progreso', 'review', 'listo']),
      prioridad: z.enum(['alta', 'media', 'baja']),
      asignado_a: z.string().uuid().nullable(),
      asignado_a_usuario: UsuarioResumenSchema.nullable(),
      creado_por: z.string().uuid(),
      creado_por_usuario: UsuarioResumenSchema,
      fecha_vcto: z.string().nullable().openapi({ example: '2026-07-15' }),
      etiquetas: z.array(z.string()),
      archivado: z.boolean(),
      archivado_en: z.string().datetime().nullable(),
      creado_en: z.string().datetime(),
      actualizado_en: z.string().datetime(),
      version: z.number().int().positive(),
    })
    .openapi('Ticket')
)

export const CreateTicketBodySchema = z
  .object({
    titulo: z.string().min(1).max(200).openapi({ example: 'Implementar drag & drop' }),
    descripcion: z.string().optional().openapi({ example: 'Usar @dnd-kit para mover tarjetas.' }),
    prioridad: z.enum(['alta', 'media', 'baja']).optional().default('media'),
    fecha_vcto: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato YYYY-MM-DD requerido')
      .optional()
      .openapi({ example: '2026-07-15' }),
    etiquetas: z.array(z.string()).max(5).optional().default([]),
  })
  .openapi('CreateTicketBody')

export const PatchTicketBodySchema = z
  .object({
    version: z.number().int().positive({ message: 'version es requerido' }),
    titulo: z.string().min(1).max(200).optional(),
    descripcion: z.string().nullable().optional(),
    estado: z.enum(['por_hacer', 'en_progreso', 'review', 'listo']).optional(),
    prioridad: z.enum(['alta', 'media', 'baja']).optional(),
    asignado_a: z.string().uuid().nullable().optional(),
    fecha_vcto: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .optional(),
    etiquetas: z.array(z.string()).max(5).optional(),
    archivado: z.boolean().optional(),
  })
  .openapi('PatchTicketBody')

const ticketSecurity = [{ bearerAuth: [] }]
const ticketTags = ['Tickets']
const ticketResponses = {
  401: { description: 'Token inválido o ausente' },
  403: { description: 'Sin permisos' },
  404: { description: 'Ticket no encontrado' },
}

registry.registerPath({
  method: 'get',
  path: '/tickets',
  summary: 'Listar tickets',
  description: 'Devuelve todos los tickets activos (archivado = false).',
  tags: ticketTags,
  security: ticketSecurity,
  responses: {
    200: {
      description: 'Lista de tickets',
      content: {
        'application/json': {
          schema: z.object({ data: z.array(TicketSchema), error: z.null() }),
        },
      },
    },
    ...ticketResponses,
  },
})

registry.registerPath({
  method: 'get',
  path: '/tickets/{id}',
  summary: 'Obtener ticket',
  tags: ticketTags,
  security: ticketSecurity,
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: {
      description: 'Ticket encontrado',
      content: {
        'application/json': {
          schema: z.object({ data: TicketSchema, error: z.null() }),
        },
      },
    },
    ...ticketResponses,
  },
})

registry.registerPath({
  method: 'post',
  path: '/tickets',
  summary: 'Crear ticket',
  tags: ticketTags,
  security: ticketSecurity,
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: CreateTicketBodySchema } },
    },
  },
  responses: {
    201: {
      description: 'Ticket creado',
      content: {
        'application/json': {
          schema: z.object({ data: TicketSchema, error: z.null() }),
        },
      },
    },
    422: { description: 'Error de validación' },
    ...ticketResponses,
  },
})

registry.registerPath({
  method: 'patch',
  path: '/tickets/{id}',
  summary: 'Actualizar ticket',
  description: 'Actualización parcial. Cubre edición, cambio de estado y archivado. `version` es obligatorio.',
  tags: ticketTags,
  security: ticketSecurity,
  request: {
    params: z.object({ id: z.string().uuid() }),
    body: {
      required: true,
      content: { 'application/json': { schema: PatchTicketBodySchema } },
    },
  },
  responses: {
    200: {
      description: 'Ticket actualizado',
      content: {
        'application/json': {
          schema: z.object({ data: TicketSchema, error: z.null() }),
        },
      },
    },
    409: { description: 'Conflicto de versión — el ticket fue modificado por otro usuario' },
    422: { description: 'Error de validación' },
    ...ticketResponses,
  },
})
