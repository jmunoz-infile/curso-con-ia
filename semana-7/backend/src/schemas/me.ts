import { registry, z } from './registry'
import { UsuarioSchema } from './common'

export const PatchMeBodySchema = z
  .object({
    tema: z.enum(['light', 'dark']),
  })
  .openapi('PatchMeBody')

registry.registerPath({
  method: 'patch',
  path: '/me',
  summary: 'Actualizar perfil propio',
  description: 'En v1 solo permite cambiar el tema (light/dark).',
  tags: ['Perfil'],
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: PatchMeBodySchema } },
    },
  },
  responses: {
    200: {
      description: 'Perfil actualizado',
      content: {
        'application/json': {
          schema: z.object({ data: UsuarioSchema, error: z.null() }),
        },
      },
    },
    401: { description: 'Token inválido o ausente' },
    422: { description: 'Valor de tema inválido' },
  },
})
