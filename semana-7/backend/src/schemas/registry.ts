import { extendZodWithOpenApi, OpenApiGeneratorV31, OpenAPIRegistry } from '@asteasolutions/zod-to-openapi'
import { z } from 'zod'

extendZodWithOpenApi(z)

export { z }
export const registry = new OpenAPIRegistry()

export function generateSpec() {
  const generator = new OpenApiGeneratorV31(registry.definitions)
  return generator.generateDocument({
    openapi: '3.1.0',
    info: {
      title: 'Mini Jira API',
      version: '1.0',
      description: 'API REST para Mini Jira — sistema de gestión de tickets Kanban',
    },
    servers: [{ url: '/api/v1', description: 'API v1' }],
  })
}
