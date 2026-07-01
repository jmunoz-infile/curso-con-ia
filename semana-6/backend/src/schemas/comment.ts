import { registry, z } from './registry'

const AutorResumenSchema = z.object({
  id: z.string().uuid(),
  nombre: z.string(),
})

export const ComentarioSchema = registry.register(
  'Comentario',
  z
    .object({
      id: z.string().uuid(),
      ticket_id: z.string().uuid(),
      autor_id: z.string().uuid(),
      cuerpo: z.string().max(2000),
      creado_en: z.string().datetime(),
      autor: AutorResumenSchema,
    })
    .openapi('Comentario')
)

export const CreateCommentBodySchema = z
  .object({
    cuerpo: z
      .string()
      .min(1, 'El cuerpo no puede estar vacío')
      .max(2000, 'El cuerpo no puede superar 2000 caracteres')
      .openapi({ example: 'Revisé el diseño, hay un problema con el contraste.' }),
  })
  .openapi('CreateCommentBody')

const commentSecurity = [{ bearerAuth: [] }]
const commentTags = ['Comentarios']
const commentParams = z.object({ id: z.string().uuid() })

registry.registerPath({
  method: 'get',
  path: '/tickets/{id}/comments',
  summary: 'Listar comentarios',
  description: 'Devuelve todos los comentarios de un ticket ordenados cronológicamente.',
  tags: commentTags,
  security: commentSecurity,
  request: { params: commentParams },
  responses: {
    200: {
      description: 'Lista de comentarios',
      content: {
        'application/json': {
          schema: z.object({ data: z.array(ComentarioSchema), error: z.null() }),
        },
      },
    },
    401: { description: 'Token inválido o ausente' },
    404: { description: 'Ticket no encontrado' },
  },
})

registry.registerPath({
  method: 'post',
  path: '/tickets/{id}/comments',
  summary: 'Crear comentario',
  tags: commentTags,
  security: commentSecurity,
  request: {
    params: commentParams,
    body: {
      required: true,
      content: { 'application/json': { schema: CreateCommentBodySchema } },
    },
  },
  responses: {
    201: {
      description: 'Comentario creado',
      content: {
        'application/json': {
          schema: z.object({ data: ComentarioSchema, error: z.null() }),
        },
      },
    },
    401: { description: 'Token inválido o ausente' },
    404: { description: 'Ticket no encontrado' },
    422: { description: 'Error de validación' },
  },
})

registry.registerPath({
  method: 'delete',
  path: '/tickets/{id}/comments/{commentId}',
  summary: 'Eliminar comentario',
  tags: commentTags,
  security: commentSecurity,
  request: {
    params: z.object({ id: z.string().uuid(), commentId: z.string().uuid() }),
  },
  responses: {
    204: { description: 'Comentario eliminado' },
    401: { description: 'Token inválido o ausente' },
    403: { description: 'Sin permisos' },
    404: { description: 'Ticket o comentario no encontrado' },
  },
})
