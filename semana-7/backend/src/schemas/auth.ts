import { registry, z } from './registry'
import { UsuarioSchema } from './common'

export const LoginBodySchema = z
  .object({
    email: z.string().email().openapi({ example: 'ana@company.com' }),
    password: z.string().min(1).openapi({ example: 's3cr3t' }),
  })
  .openapi('LoginBody')

export const LoginResponseDataSchema = z.object({
  token: z.string().openapi({ example: 'eyJhbGciOiJIUzI1NiJ9...' }),
  user: UsuarioSchema,
})

registry.registerPath({
  method: 'post',
  path: '/auth/login',
  summary: 'Login',
  description: 'Autentica al usuario y devuelve un JWT de 8 horas.',
  tags: ['Auth'],
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: LoginBodySchema } },
    },
  },
  responses: {
    200: {
      description: 'Login exitoso',
      content: {
        'application/json': {
          schema: z.object({ data: LoginResponseDataSchema, error: z.null() }),
        },
      },
    },
    401: { description: 'Credenciales incorrectas' },
    403: { description: 'Cuenta desactivada' },
  },
})

registry.registerPath({
  method: 'post',
  path: '/auth/logout',
  summary: 'Logout',
  description: 'Invalida la sesión. El cliente elimina el token independientemente.',
  tags: ['Auth'],
  security: [{ bearerAuth: [] }],
  responses: {
    204: { description: 'Sesión cerrada' },
    401: { description: 'Token inválido o ausente' },
  },
})
