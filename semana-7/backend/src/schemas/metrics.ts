import { registry, z } from './registry'

export const MetricaMensualSchema = z
  .object({
    mes: z.string().openapi({ example: 'ene 26' }),
    total: z.number().int().nonnegative(),
  })
  .openapi('MetricaMensual')

export const MetricaEstadoSchema = z
  .object({
    estado: z.enum(['por_hacer', 'en_progreso', 'review', 'listo']),
    total: z.number().int().nonnegative(),
  })
  .openapi('MetricaEstado')

const metricsSecurity = [{ bearerAuth: [] }]
const metricsTags = ['Métricas']

registry.registerPath({
  method: 'get',
  path: '/metrics/monthly',
  summary: 'Tickets por mes',
  description: 'Tickets creados agrupados por mes — últimos 6 meses. `mes` en formato MMM YY (es-ES).',
  tags: metricsTags,
  security: metricsSecurity,
  responses: {
    200: {
      description: 'Métricas mensuales',
      content: {
        'application/json': {
          schema: z.object({ data: z.array(MetricaMensualSchema), error: z.null() }),
        },
      },
    },
    401: { description: 'Token inválido o ausente' },
  },
})

registry.registerPath({
  method: 'get',
  path: '/metrics/by-status',
  summary: 'Tickets por estado',
  description: 'Conteo de tickets activos (archivado = false) agrupados por estado.',
  tags: metricsTags,
  security: metricsSecurity,
  responses: {
    200: {
      description: 'Métricas por estado',
      content: {
        'application/json': {
          schema: z.object({ data: z.array(MetricaEstadoSchema), error: z.null() }),
        },
      },
    },
    401: { description: 'Token inválido o ausente' },
  },
})
