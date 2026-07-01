import { registry, z } from './registry'
import { UsuarioSchema } from './common'

export const CreateUserBodySchema = z
  .object({
    nombre: z.string().min(1, 'El nombre es requerido').openapi({ example: 'María Pérez' }),
    email: z.string().email('Formato email inválido').openapi({ example: 'maria@company.com' }),
    password: z.string().min(1, 'La contraseña es requerida'),
    rol: z.enum(['admin', 'user']),
  })
  .openapi('CreateUserBody')

export const PatchUserBodySchema = z
  .object({
    activo: z.boolean(),
  })
  .openapi('PatchUserBody')

const userSecurity = [{ bearerAuth: [] }]
const userTags = ['Usuarios']

registry.registerPath({
  method: 'get',
  path: '/users',
  summary: 'Listar usuarios',
  description: 'Devuelve todos los usuarios (activos e inactivos).',
  tags: userTags,
  security: userSecurity,
  responses: {
    200: {
      description: 'Lista de usuarios',
      content: {
        'application/json': {
          schema: z.object({ data: z.array(UsuarioSchema), error: z.null() }),
        },
      },
    },
    401: { description: 'Token inválido o ausente' },
  },
})

registry.registerPath({
  method: 'post',
  path: '/users',
  summary: 'Crear usuario',
  description: 'Solo accesible para admin.',
  tags: userTags,
  security: userSecurity,
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: CreateUserBodySchema } },
    },
  },
  responses: {
    201: {
      description: 'Usuario creado',
      content: {
        'application/json': {
          schema: z.object({ data: UsuarioSchema, error: z.null() }),
        },
      },
    },
    401: { description: 'Token inválido o ausente' },
    403: { description: 'Sin permisos (no admin)' },
    409: { description: 'Email ya registrado' },
    422: { description: 'Error de validación' },
  },
})

registry.registerPath({
  method: 'patch',
  path: '/users/{id}',
  summary: 'Actualizar usuario',
  description: 'Solo accesible para admin. En v1 solo permite activar/desactivar cuenta.',
  tags: userTags,
  security: userSecurity,
  request: {
    params: z.object({ id: z.string().uuid() }),
    body: {
      required: true,
      content: { 'application/json': { schema: PatchUserBodySchema } },
    },
  },
  responses: {
    200: {
      description: 'Usuario actualizado',
      content: {
        'application/json': {
          schema: z.object({ data: UsuarioSchema, error: z.null() }),
        },
      },
    },
    401: { description: 'Token inválido o ausente' },
    403: { description: 'Sin permisos (no admin)' },
    404: { description: 'Usuario no encontrado' },
  },
})
