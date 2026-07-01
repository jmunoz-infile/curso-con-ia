# Correction Prompt — Mini Jira API Security Fixes

Eres un especialista en seguridad de aplicaciones web. Debes aplicar las correcciones de seguridad listadas a continuación en orden de severidad, sobre el backend Next.js ubicado en `backend/`. **No modifiques ningún comportamiento funcional existente; solo aplica las correcciones de seguridad.**

Lee cada archivo antes de modificarlo. Crea tests o actualiza los existentes solo si el archivo de tests correspondiente ya existe.

---

## CRÍTICO — Aplicar primero

### C-01: Validar `JWT_SECRET` y `SUPABASE_SERVICE_ROLE_KEY` en startup

**Archivo a modificar:** `src/lib/auth.ts`  
**Archivo a modificar:** `src/lib/supabase.ts`

En `src/lib/auth.ts`, reemplaza la inicialización del secreto con una validación explícita que lance un error descriptivo si la variable no está definida:

```ts
// Antes:
const secret = new TextEncoder().encode(process.env.JWT_SECRET!)

// Después:
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET no definida o demasiado corta (mínimo 32 caracteres)')
}
const secret = new TextEncoder().encode(process.env.JWT_SECRET)
```

En `src/lib/supabase.ts`, añade la misma validación para `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`:

```ts
// Antes:
const supabaseUrl = process.env.SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

// Después:
if (!process.env.SUPABASE_URL) throw new Error('SUPABASE_URL no definida')
if (!process.env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('SUPABASE_SERVICE_ROLE_KEY no definida')
const supabaseUrl = process.env.SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
```

### C-02: Documentar el riesgo de service_role key y añadir comentario de seguridad

**Archivo a modificar:** `src/lib/supabase.ts`

Añade un comentario de seguridad prominente que indique que esta key bypassa RLS y que solo debe usarse en operaciones de servidor donde los controles de acceso se realizan en la capa de aplicación (como ya hace este backend). Si en el futuro se añaden funcionalidades multi-tenant que requieran RLS, se deberá crear un cliente separado con la `anon` key y el JWT del usuario.

```ts
// ADVERTENCIA DE SEGURIDAD: service_role bypassa RLS en Supabase.
// Este cliente solo debe usarse en server-side API routes donde los
// controles de acceso (requireAuth + checks de rol) ya están aplicados.
// NUNCA exponer esta key al cliente.
export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false },
})
```

---

## ALTO — Aplicar segundo

### A-01: Añadir rate limiting en el endpoint de login

**Archivo a modificar:** `src/app/api/v1/auth/login/route.ts`

Implementa rate limiting basado en IP usando una solución ligera. La opción más simple con Next.js en Edge/Node es usar `@upstash/ratelimit` con Redis, o implementar un contador en memoria si se trata de un servidor single-instance. Si el proyecto ya tiene Redis o Upstash configurado, úsalo. Si no, implementa un rate limiter en memoria con ventana deslizante: máximo 5 intentos por IP por cada 15 minutos.

Alternativa inmediata sin dependencia externa (en memoria, válida para single-instance):

```ts
// Añadir al inicio del archivo, fuera del handler:
const loginAttempts = new Map<string, { count: number; resetAt: number }>()
const RATE_LIMIT = 5
const WINDOW_MS = 15 * 60 * 1000

function checkRateLimit(ip: string): boolean {
  const now = Date.now()
  const entry = loginAttempts.get(ip)
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + WINDOW_MS })
    return true
  }
  if (entry.count >= RATE_LIMIT) return false
  entry.count++
  return true
}

// Dentro del handler POST, antes del parse:
const ip = req.headers.get('x-forwarded-for') ?? req.headers.get('x-real-ip') ?? 'unknown'
if (!checkRateLimit(ip)) {
  return apiError(429, 'BAD_REQUEST', 'Demasiados intentos. Intenta de nuevo en 15 minutos.')
}
```

Añade también el código `'TOO_MANY_REQUESTS'` al tipo `ApiErrorCode` en `src/lib/response.ts`.

### A-02: Restringir GET /users a rol admin

**Archivo a modificar:** `src/app/api/v1/users/route.ts`

Añade la verificación de rol `admin` en el handler `GET`, igual que ya existe en el `POST`:

```ts
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    if (user.rol !== 'admin') {
      return apiError(403, 'FORBIDDEN', 'Solo un admin puede listar usuarios')
    }
    // resto del código sin cambios
  }
}
```

### A-03: Proteger la documentación API con autenticación

**Archivos a modificar:** `src/app/api/docs/route.ts`, `src/app/api/docs/spec/route.ts`

Añade `requireAuth` en ambos handlers. Si la documentación debe ser accesible en desarrollo sin token, añade una condición basada en `NODE_ENV`:

```ts
// docs/route.ts
import { requireAuth } from '@/lib/auth'
import { handleError } from '@/lib/response'
import type { NextRequest } from 'next/server'

export async function GET(req: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    try {
      await requireAuth(req)
    } catch (err) {
      return handleError(err)
    }
  }
  // resto del código HTML sin cambios
}
```

Aplica el mismo patrón a `docs/spec/route.ts`.

### A-04: Añadir hashes SRI a los recursos CDN de Swagger UI

**Archivo a modificar:** `src/app/api/docs/route.ts`

Fija las URLs a una versión exacta de `swagger-ui-dist` y añade los atributos `integrity` con hashes SHA-384. Para swagger-ui-dist 5.17.14 (última estable al corte de esta auditoría):

1. Instala la dependencia localmente: `npm install swagger-ui-dist@5.17.14 --save-dev` y sirve los assets desde `/public/swagger-ui/` en lugar de la CDN. Esta es la opción más segura.

2. Si prefieres mantener la CDN, genera los hashes SRI con `openssl dgst -sha384 -binary swagger-ui-bundle.js | openssl base64 -A` y añade:
```html
<link rel="stylesheet" 
  href="https://unpkg.com/swagger-ui-dist@5.17.14/swagger-ui.css"
  integrity="sha384-[HASH_AQUI]" crossorigin="anonymous" />
<script 
  src="https://unpkg.com/swagger-ui-dist@5.17.14/swagger-ui-bundle.js"
  integrity="sha384-[HASH_AQUI]" crossorigin="anonymous"></script>
```

### A-05: Añadir cabeceras de seguridad HTTP en next.config.ts

**Archivo a modificar:** `next.config.ts`

Añade las cabeceras de seguridad faltantes en la misma configuración `headers()`. Aplícalas a `source: '/:path*'` (todas las rutas, no solo `/api/`):

```ts
// Añadir una segunda entrada en el array de returns, o extender la existente:
{
  source: '/:path*',
  headers: [
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    {
      key: 'Strict-Transport-Security',
      value: 'max-age=31536000; includeSubDomains',
    },
    {
      key: 'Content-Security-Policy',
      value: [
        "default-src 'self'",
        "script-src 'self' https://unpkg.com",  // ajustar cuando se elimine CDN (A-04)
        "style-src 'self' https://unpkg.com 'unsafe-inline'",
        "img-src 'self' data:",
        "connect-src 'self'",
        "frame-ancestors 'none'",
      ].join('; '),
    },
  ],
},
```

---

## MEDIO — Aplicar tercero

### M-01: Fortalecer la política de contraseñas

**Archivo a modificar:** `src/schemas/user.ts`

```ts
// Antes:
password: z.string().min(1, 'La contraseña es requerida'),

// Después:
password: z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .max(128, 'La contraseña no puede superar 128 caracteres'),
```

### M-02: Validar parámetros de ruta como UUID antes de consultar la BD

**Archivos a modificar:** todos los route handlers que usan `[id]` y `[ticketId]` como parámetros de URL:
- `src/app/api/v1/tickets/[id]/route.ts`
- `src/app/api/v1/tickets/[id]/comments/route.ts`
- `src/app/api/v1/tickets/[id]/comments/[commentId]/route.ts`
- `src/app/api/v1/tickets/[id]/lock/route.ts`
- `src/app/api/v1/audit/[ticketId]/route.ts`
- `src/app/api/v1/users/[id]/route.ts`

Añade un helper en `src/lib/response.ts` (o en un nuevo `src/lib/validate.ts`):

```ts
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isValidUUID(value: string): boolean {
  return UUID_RE.test(value)
}
```

En cada handler, añade la validación inmediatamente después de extraer el parámetro:

```ts
const { id } = await params
if (!isValidUUID(id)) {
  return apiError(400, 'BAD_REQUEST', `ID inválido: '${id}'`)
}
```

### M-03: Eliminar race condition en adquisición de lock — hacer la operación atómica

**Archivo a crear/modificar:** Una nueva RPC SQL `acquire_ticket_lock` en Supabase (vía migración), y actualizar `src/app/api/v1/tickets/[id]/lock/route.ts`.

Crea una migración SQL que implemente la lógica de lock de forma atómica con `FOR UPDATE SKIP LOCKED`:

```sql
-- migrations/xxxx_acquire_ticket_lock.sql
CREATE OR REPLACE FUNCTION acquire_ticket_lock(
  p_ticket_id UUID,
  p_user_id   UUID,
  p_expires_at TIMESTAMPTZ
) RETURNS TABLE (
  status TEXT,
  ticket_id UUID,
  user_id UUID,
  expires_at TIMESTAMPTZ,
  blocker_id UUID,
  blocker_nombre TEXT
) LANGUAGE plpgsql AS $$
DECLARE
  v_lock ticket_locks%ROWTYPE;
BEGIN
  -- Lock atómico: leer y escribir en la misma transacción
  SELECT * INTO v_lock FROM ticket_locks
    WHERE ticket_locks.ticket_id = p_ticket_id
    AND ticket_locks.expires_at > NOW()
    FOR UPDATE SKIP LOCKED;

  IF FOUND THEN
    IF v_lock.user_id = p_user_id THEN
      -- Mismo usuario: renovar
      UPDATE ticket_locks SET expires_at = p_expires_at
        WHERE ticket_locks.ticket_id = p_ticket_id;
      RETURN QUERY SELECT 'renewed', p_ticket_id, p_user_id, p_expires_at, NULL::UUID, NULL::TEXT;
    ELSE
      -- Otro usuario: conflicto
      RETURN QUERY SELECT 'conflict', p_ticket_id, v_lock.user_id, v_lock.expires_at,
        v_lock.user_id, (SELECT nombre FROM usuarios WHERE id = v_lock.user_id);
    END IF;
  ELSE
    -- Sin lock activo: insertar
    INSERT INTO ticket_locks(ticket_id, user_id, expires_at)
      VALUES (p_ticket_id, p_user_id, p_expires_at)
      ON CONFLICT (ticket_id) DO UPDATE SET user_id = p_user_id, expires_at = p_expires_at;
    RETURN QUERY SELECT 'created', p_ticket_id, p_user_id, p_expires_at, NULL::UUID, NULL::TEXT;
  END IF;
END;
$$;
```

Actualiza el handler para llamar a `supabase.rpc('acquire_ticket_lock', {...})` en lugar del patrón read-then-write actual.

### M-04: Añadir logging estructurado de eventos de seguridad

**Archivo a modificar:** `src/lib/response.ts`  
**Archivos a modificar:** `src/app/api/v1/auth/login/route.ts`, `src/lib/auth.ts`

Crea un helper de logging de seguridad mínimo:

```ts
// En src/lib/response.ts o un nuevo src/lib/logger.ts
export function logSecurityEvent(
  event: 'AUTH_FAILURE' | 'TOKEN_INVALID' | 'FORBIDDEN' | 'BRUTE_FORCE',
  context: Record<string, unknown>
) {
  console.warn(JSON.stringify({
    ts: new Date().toISOString(),
    security_event: event,
    ...context,
  }))
}
```

Usa este helper en:
- `login/route.ts`: loguear `AUTH_FAILURE` cuando las credenciales son incorrectas (sin incluir la contraseña en el log).
- `src/lib/auth.ts` en `requireAuth`: loguear `TOKEN_INVALID` con el IP y la ruta.
- `users/[id]/route.ts` y `users/route.ts`: loguear `FORBIDDEN` cuando un no-admin intenta acceder.

---

## BAJO — Aplicar último

### B-01: Añadir `jti` al JWT para permitir revocación futura

**Archivo a modificar:** `src/lib/auth.ts`

```ts
import { jwtVerify, SignJWT } from 'jose'
import { randomUUID } from 'crypto'  // añadir import

export async function signToken(payload: TokenPayload): Promise<string> {
  return new SignJWT(payload as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setJti(randomUUID())         // ← añadir JTI para revocación futura
    .setExpirationTime('8h')
    .sign(secret)
}
```

El `jti` no revoca tokens por sí solo, pero establece la infraestructura para una denylist futura. Considera también reducir la expiración a `2h` y añadir refresh tokens.

### B-02: Eliminar el fallback de `FRONTEND_ORIGIN` a localhost

**Archivo a modificar:** `next.config.ts`

```ts
// Antes:
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173'

// Después:
if (!process.env.FRONTEND_ORIGIN && process.env.NODE_ENV === 'production') {
  throw new Error('FRONTEND_ORIGIN no definida en producción')
}
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173'
```

### B-03: Corregir código de error para token ausente vs. token inválido

**Archivo a modificar:** `src/lib/auth.ts`

```ts
// Añadir 'UNAUTHORIZED' a ApiErrorCode en src/lib/response.ts

// En requireAuth, cuando falta el header:
err.code = 'UNAUTHORIZED'   // ← no es TOKEN_EXPIRED, el token no existía
err.status = 401

// Cuando el token existe pero es inválido/expirado:
err.code = 'TOKEN_EXPIRED'  // ← mantener para tokens inválidos/expirados
err.status = 401
```

---

## Checklist de verificación post-corrección

- [ ] C-01: `npm run dev` falla con mensaje claro si `JWT_SECRET` no está definida
- [ ] C-01: `npm run dev` falla con mensaje claro si `SUPABASE_SERVICE_ROLE_KEY` no está definida
- [ ] A-01: El endpoint `POST /api/v1/auth/login` devuelve 429 tras 5 intentos desde la misma IP
- [ ] A-02: `GET /api/v1/users` con token de rol `user` devuelve 403
- [ ] A-03: `GET /api/docs` sin token en producción devuelve 401
- [ ] A-04: Los recursos de Swagger tienen atributo `integrity` o se sirven localmente
- [ ] A-05: `curl -I https://[host]/api/v1/me` muestra `X-Frame-Options`, `X-Content-Type-Options` y `Strict-Transport-Security`
- [ ] M-01: `POST /api/v1/users` con `password: "a"` devuelve error de validación
- [ ] M-02: `GET /api/v1/tickets/not-a-uuid` devuelve 400 sin llegar a la BD
- [ ] M-03: Dos peticiones simultáneas de lock sobre el mismo ticket nunca producen dos locks activos
- [ ] B-03: `POST /api/v1/auth/login` sin cabecera `Authorization` devuelve `code: "UNAUTHORIZED"`, no `TOKEN_EXPIRED`
