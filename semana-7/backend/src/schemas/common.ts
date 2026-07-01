import { registry, z } from './registry'

export const UsuarioResumenSchema = registry.register(
  'UsuarioResumen',
  z
    .object({
      id: z.string().uuid(),
      nombre: z.string(),
      email: z.string().email(),
    })
    .openapi('UsuarioResumen')
)

export const UsuarioSchema = registry.register(
  'Usuario',
  z
    .object({
      id: z.string().uuid(),
      nombre: z.string(),
      email: z.string().email(),
      rol: z.enum(['admin', 'user']),
      tema: z.enum(['light', 'dark']),
      activo: z.boolean(),
      creado_en: z.string().datetime(),
    })
    .openapi('Usuario')
)

export const ErrorBodySchema = z
  .object({
    code: z.string(),
    message: z.string(),
    field: z.string().optional(),
  })
  .openapi('ErrorBody')

export const ErrorResponseSchema = z
  .object({ data: z.null(), error: ErrorBodySchema })
  .openapi('ErrorResponse')

export const BearerAuth = registry.registerComponent('securitySchemes', 'bearerAuth', {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'JWT',
})
