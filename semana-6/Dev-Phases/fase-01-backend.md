# Fase 01 — Backend: API REST Next.js + Supabase

**Proyecto:** Mini Jira  
**Fecha:** 2026-06-24  
**Estado:** Completada  
**Rama / Directorio:** `backend/`

---

## Objetivo de la fase

Construir el backend completo del sistema a partir de los documentos de diseño (`api-contract.md` y `database-schema.yaml`), incluyendo:

- Proyecto Next.js 15 configurado como API server
- Conexión a Supabase via SDK oficial (singleton)
- Autenticación con JWT propio (no Supabase Auth)
- Endpoints P0: auth y tickets
- Sistema de bloqueo optimista de tickets (locks)
- Audit log atómico para cambios de estado
- Documentación OpenAPI + Swagger UI en vivo

---

## Decisiones técnicas adoptadas

| Decisión | Elección | Razón |
|---|---|---|
| Framework | Next.js 15 App Router | Route Handlers nativos, TypeScript first, sin dependencia extra de Express |
| Cliente Supabase | `@supabase/supabase-js` v2 | SDK oficial con PostgREST integrado; sin pooling manual porque el SDK usa REST API |
| Pooling | Supavisor (puerto 6543) anotado en `.env.example` | Para futura integración con Prisma/pg directo; el SDK no lo necesita |
| Auth | `jose` v5 — JWT HS256, TTL 8h | Compatible con Edge Runtime; no Supabase Auth porque se necesitan JWTs propios |
| Password hashing | `bcryptjs` | Sin binarios nativos; funciona en cualquier entorno Node.js |
| Validación | `zod` v3 con `.openapi()` | Una sola fuente de verdad para validación y spec OpenAPI |
| OpenAPI | `@asteasolutions/zod-to-openapi` v7 | Genera el spec en runtime desde los schemas Zod; siempre sincronizado |
| TypeScript | `strict: true` | Detecta errores de tipo antes de runtime |
| Envelope | `{ data: T \| null, error: { code, message, field? } \| null }` | Contrato definido en `api-contract.md`; interceptor Axios del frontend lo espera |
| Puerto | 3001 | Para no colisionar con el frontend Vite en 5173 |

---

## Estructura de archivos creados

```
backend/
├── package.json               # Next.js 15, supabase-js, jose, bcryptjs, zod, zod-to-openapi
├── tsconfig.json              # strict: true, paths @/*
├── next.config.ts
├── .env.example               # SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, JWT_SECRET
├── .gitignore
│
└── src/
    ├── types/
    │   └── index.ts           # EstadoTicket, PrioridadTicket, Rol, Tema, Ticket,
    │                          #   Usuario, TicketLock, AuditLogEntry, TokenPayload
    │
    ├── lib/
    │   ├── supabase.ts        # Singleton createClient — NUNCA instanciar en un route
    │   ├── auth.ts            # signToken, verifyToken, requireAuth(req)
    │   └── response.ts        # ok(), created(), noContent(), apiError(), handleError()
    │
    ├── schemas/
    │   ├── registry.ts        # extendZodWithOpenApi(z), OpenAPIRegistry, generateSpec()
    │   ├── common.ts          # UsuarioResumenSchema, UsuarioSchema, bearerAuth security scheme
    │   ├── auth.ts            # LoginBodySchema + registerPath para login/logout
    │   ├── ticket.ts          # TicketSchema, CreateTicketBodySchema, PatchTicketBodySchema
    │   │                      #   + registerPath para los 4 endpoints de tickets
    │   ├── lock.ts            # TicketLockSchema + registerPath para POST/DELETE lock
    │   └── audit.ts           # AuditLogEntrySchema + registerPath para GET audit
    │
    └── app/
        ├── layout.tsx         # Mínimo requerido por App Router
        └── api/
            ├── docs/
            │   ├── route.ts            # GET /api/docs → Swagger UI (CDN)
            │   └── spec/
            │       └── route.ts        # GET /api/docs/spec → OpenAPI JSON en runtime
            └── v1/
                ├── auth/
                │   ├── login/route.ts  # POST /api/v1/auth/login
                │   └── logout/route.ts # POST /api/v1/auth/logout
                ├── tickets/
                │   ├── route.ts        # GET + POST /api/v1/tickets
                │   └── [id]/
                │       ├── route.ts    # GET + PATCH /api/v1/tickets/:id
                │       └── lock/
                │           └── route.ts # POST + DELETE /api/v1/tickets/:id/lock
                └── audit/
                    └── [ticketId]/
                        └── route.ts    # GET /api/v1/audit/:ticketId
```

---

## Migraciones de base de datos (Supabase)

Las migraciones se aplicaron via MCP `apply_migration` sobre el proyecto Supabase existente que ya tenía las tablas `usuarios`, `tickets` y `comentarios`.

### Migration 1 — `create_ticket_locks`

```sql
CREATE TABLE public.ticket_locks (
  ticket_id  UUID        PRIMARY KEY REFERENCES public.tickets(id) ON DELETE CASCADE,
  user_id    UUID        NOT NULL    REFERENCES public.usuarios(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_ticket_locks_expires_at ON public.ticket_locks (expires_at);
```

**Diseño clave:** `ticket_id` es PK — garantiza un solo bloqueo por ticket a nivel de BD.

### Migration 2 — `create_audit_log`

```sql
CREATE TABLE public.audit_log (
  id             UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id      UUID         NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
  user_id        UUID         NOT NULL REFERENCES public.usuarios(id) ON DELETE RESTRICT,
  campo          VARCHAR(100) NOT NULL,
  valor_anterior TEXT,
  valor_nuevo    TEXT,
  creado_en      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_log_ticket_id_creado_en ON public.audit_log (ticket_id, creado_en);
```

**Diseño clave:** índice compuesto `(ticket_id, creado_en)` cubre la query principal (filtrar por ticket + ordenar cronológico) sin sort extra.

### Migration 3 — `create_patch_ticket_atomic_rpc`

```sql
CREATE OR REPLACE FUNCTION public.patch_ticket_atomic(
  p_ticket_id UUID, p_user_id UUID, p_version INT,
  p_titulo TEXT DEFAULT NULL, ...
)
RETURNS SETOF public.tickets
LANGUAGE plpgsql SECURITY DEFINER
AS $$
BEGIN
  -- UPDATE tickets (version check + todos los campos)
  -- Si version no coincide → RAISE EXCEPTION 'CONFLICT: ...'
  -- Si estado cambió → INSERT INTO audit_log (atómico, misma transacción)
  -- RETURN QUERY SELECT * FROM tickets WHERE id = p_ticket_id
END;
$$;
```

**Por qué RPC y no trigger:** un trigger `AFTER UPDATE` no puede recibir el `user_id` del autor del cambio sin session variables (que no persisten entre llamadas REST). La RPC recibe todos los parámetros explícitamente y ejecuta todo en una transacción PostgreSQL nativa.

---

## Endpoints implementados

### P0 — Autenticación

#### `POST /api/v1/auth/login`
- Valida con `LoginBodySchema` (Zod)
- Busca usuario en `usuarios` por email (incluyendo `password_hash`)
- Compara password con `bcrypt.compare`
- Verifica `activo: true`
- Firma JWT con `jose` (HS256, 8h)
- Devuelve `{ token, user }` sin `password_hash`

#### `POST /api/v1/auth/logout`
- Verifica JWT via `requireAuth(req)`
- Devuelve 204 — token stateless, invalidación real en el cliente

### P0 — Tickets

#### `GET /api/v1/tickets`
- Auth requerida
- Query: `tickets` WHERE `archivado = false` con joins inline de usuarios
- Join disambiguation: `usuarios!tickets_asignado_a_fkey` y `usuarios!tickets_creado_por_fkey`

#### `GET /api/v1/tickets/:id`
- Auth requerida
- Mismo select con joins; 404 si no existe

#### `POST /api/v1/tickets`
- Auth requerida
- Valida con `CreateTicketBodySchema`
- Asigna `creado_por` desde JWT (cliente no lo envía)
- `estado: 'por_hacer'` y `version: 1` asignados por el servidor

#### `PATCH /api/v1/tickets/:id` ⚡ Atómico
1. Verifica auth y permisos (fetch previo para `creado_por` y `rol`)
2. Llama a `supabase.rpc('patch_ticket_atomic', { ...todos_los_campos })` 
3. La RPC verifica versión, aplica cambios e inserta audit_log si `estado` cambia — **todo en una transacción PostgreSQL**
4. SELECT final con joins para el response
- Errores mapeados desde `rpcError.message`: `NOT_FOUND` → 404, `CONFLICT` → 409

### Extra — Locks

#### `POST /api/v1/tickets/:id/lock`
- Busca bloqueo activo: `expires_at > NOW()`
- **Mismo usuario** → UPDATE `expires_at` (renovar), responde 200
- **Otro usuario activo** → 409 con `meta: { blocker_id, blocker_nombre, expires_at }`
- **Sin bloqueo activo** → UPSERT (cubre el caso de lock expirado de otro usuario), responde 201
- Timeout: 5 minutos (constante `LOCK_TIMEOUT_MINUTES`)

#### `DELETE /api/v1/tickets/:id/lock`
- Busca bloqueo activo
- 404 si no existe; 403 si no es el propietario; 204 si se elimina

### Extra — Audit Log

#### `GET /api/v1/audit/:ticketId`
- Auth requerida
- Verifica que el ticket existe (404 si no)
- Devuelve `audit_log` con join de `usuarios` ordenado ASC por `creado_en`

---

## Patrones establecidos

### Singleton Supabase

```typescript
// src/lib/supabase.ts
export const supabase = createClient(url, serviceKey, { auth: { persistSession: false } })
// Importar este `supabase` en cualquier route — NUNCA hacer createClient() dentro de un handler
```

### Envelope de respuesta

```typescript
// src/lib/response.ts
ok(data)           // { data, error: null } — 200
created(data)      // { data, error: null } — 201
noContent()        // { data: null, error: null } — 204
apiError(status, code, message, field?, meta?)  // { data: null, error: {...} }
handleError(err)   // ZodError → 422; error tipado → status del error; fallback → 500
```

### Schema Zod + OpenAPI

```typescript
// src/schemas/registry.ts — llamar extendZodWithOpenApi(z) UNA sola vez
// src/schemas/[recurso].ts — definir schema + registerPath
// src/app/api/docs/spec/route.ts — importar todos los schemas, llamar generateSpec()
// El spec se genera en runtime → siempre sincronizado con el código
```

### Route handler estándar

```typescript
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)            // 401 si no hay token
    const body = MiSchema.parse(await req.json()) // 422 si inválido (ZodError)
    // ... lógica ...
    return created(data)
  } catch (err) {
    return handleError(err)  // captura todo lo demás
  }
}
```

---

## Notas de seguridad pendientes

> Ver `backend/DB-FINDINGS.md` para el detalle completo.

Las tablas `usuarios`, `tickets`, `comentarios`, `ticket_locks` y `audit_log` tienen **RLS deshabilitado**. El backend usa `service_role_key` que bypasea RLS, pero la `anon_key` expuesta en el frontend tiene acceso total a la BD.

**Remediación pendiente para la siguiente fase:**

```sql
ALTER TABLE public.usuarios    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comentarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_locks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log   ENABLE ROW LEVEL SECURITY;
-- + Políticas por tabla según api-contract.md §Permisos
```

---

## Comandos de la fase

```bash
# Instalar dependencias
cd backend && npm install

# Verificar tipos
npm run type-check

# Desarrollo (puerto 3001)
npm run dev

# Documentación en vivo
open http://localhost:3001/api/docs

# Spec JSON (para exportar openapi.yaml)
curl http://localhost:3001/api/docs/spec | python3 -m json.tool
```

---

## Dependencias instaladas

| Paquete | Versión | Uso |
|---|---|---|
| `next` | ^15.3.4 | Framework API |
| `@supabase/supabase-js` | ^2.50.0 | Cliente Supabase |
| `jose` | ^5.9.6 | JWT (sign + verify) |
| `bcryptjs` | ^2.4.3 | Hash de contraseñas |
| `zod` | ^3.24.2 | Validación y tipos |
| `@asteasolutions/zod-to-openapi` | ^7.3.0 | Generación de spec OpenAPI |
| `typescript` | ^5.8.3 | Compilador |
| `@types/bcryptjs` | ^2.4.6 | Tipos bcryptjs |

---

## Endpoints pendientes para fases siguientes

| Prioridad | Método | Ruta | Descripción |
|---|---|---|---|
| P1 | GET | `/api/v1/tickets/:id/comments` | Listar comentarios |
| P1 | POST | `/api/v1/tickets/:id/comments` | Crear comentario + email notification |
| P1 | DELETE | `/api/v1/tickets/:id/comments/:commentId` | Borrar comentario |
| P1 | GET | `/api/v1/users` | Listar usuarios |
| P1 | POST | `/api/v1/users` | Crear usuario (solo admin) |
| P1 | PATCH | `/api/v1/users/:id` | Activar/desactivar cuenta |
| P2 | GET | `/api/v1/metrics/monthly` | Tickets por mes (últimos 6) |
| P2 | GET | `/api/v1/metrics/by-status` | Conteo por estado |
| P2 | PATCH | `/api/v1/me` | Actualizar tema del usuario |
