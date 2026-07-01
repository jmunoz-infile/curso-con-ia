# Security Report — Mini Jira API
**Auditor:** Especialista en Seguridad OWASP  
**Fecha:** 2026-06-24  
**Alcance:** `src/app/api/**`, `src/lib/supabase.ts`, `next.config.ts`  
**Metodología:** OWASP Top 10 (2021)

---

## Resumen ejecutivo

| Severidad | Cantidad |
|-----------|----------|
| CRÍTICO   | 2        |
| ALTO      | 5        |
| MEDIO     | 4        |
| BAJO      | 3        |
| **Total** | **14**   |

---

## CRÍTICO

---

### C-01 — JWT secreto no validado en startup: clave predecible si la variable de entorno no está definida

**Categoría OWASP:** A02:2021 – Cryptographic Failures  
**Archivo:** `src/lib/auth.ts` · línea 5  
**Evidencia:**
```ts
const secret = new TextEncoder().encode(process.env.JWT_SECRET!)
```
**Impacto real:**  
El operador `!` es solo una aserción de TypeScript en tiempo de compilación; en *runtime* no lanza error. Si `JWT_SECRET` no está definida en el entorno de producción, `process.env.JWT_SECRET` devuelve `undefined` y `TextEncoder.encode(undefined)` produce el encoding UTF-8 de la cadena literal `"undefined"` — una clave fija y conocida públicamente. Un atacante puede firmar tokens JWT con esa clave, asignarse cualquier `sub` (UUID de usuario) y rol `admin`, y acceder a todos los endpoints como superadministrador sin contraseña alguna.

---

### C-02 — Service Role Key de Supabase usada globalmente: bypassa Row Level Security

**Categoría OWASP:** A01:2021 – Broken Access Control / A02:2021 – Cryptographic Failures  
**Archivo:** `src/lib/supabase.ts` · líneas 3–4  
**Evidencia:**
```ts
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
export const supabase = createClient(supabaseUrl, supabaseServiceKey, { ... })
```
**Impacto real:**  
La `service_role` key tiene privilegios de superadmin en Postgres y deshabilita completamente RLS (Row Level Security). Si cualquier endpoint del API es comprometido (inyección de código, SSRF, deserialización insegura) o si la clave se filtra en logs/mensajes de error, el atacante obtiene acceso irrestricto a toda la base de datos. La `anon` key o una `role` key con permisos mínimos debería usarse para consultas de usuario. La `service_role` debería reservarse solo para operaciones administrativas aisladas que requieren escalar privilegios explícitamente.

---

## ALTO

---

### A-01 — Endpoint de login sin rate limiting ni bloqueo por intentos fallidos

**Categoría OWASP:** A07:2021 – Identification and Authentication Failures  
**Archivo:** `src/app/api/v1/auth/login/route.ts` · líneas 8–36  
**Evidencia:**
```ts
export async function POST(req: NextRequest) {
  // Sin rate limiting, sin contador de intentos, sin CAPTCHA
  const body = LoginBodySchema.parse(await req.json())
  const validPassword = user && !error && (await bcrypt.compare(body.password, user.password_hash))
  if (!user || error || !validPassword) {
    return apiError(401, 'INVALID_CREDENTIALS', 'Credenciales incorrectas')
  }
```
**Impacto real:**  
Un atacante puede realizar un ataque de fuerza bruta o credential stuffing enviando miles de peticiones POST sin ninguna restricción. Con contraseñas mínimas de 1 carácter (ver M-01) o contraseñas débiles comunes, el riesgo de compromiso de cuentas es alto. bcrypt aporta algo de latencia pero no es suficiente sin rate limiting a nivel de red/aplicación.

---

### A-02 — GET /users accesible a cualquier usuario autenticado (sin restricción de rol)

**Categoría OWASP:** A01:2021 – Broken Access Control  
**Archivo:** `src/app/api/v1/users/route.ts` · líneas 10–25  
**Evidencia:**
```ts
export async function GET(req: NextRequest) {
  try {
    await requireAuth(req)  // ← solo verifica autenticación, no rol
    const { data, error } = await supabase
      .from('usuarios')
      .select('id, nombre, email, rol, tema, activo, creado_en')
      .order('creado_en', { ascending: true })
    return ok(data)
  }
```
**Impacto real:**  
Cualquier usuario con rol `user` puede obtener el listado completo de todos los usuarios del sistema con sus emails, roles y estado de cuenta. Esta información facilita ataques de phishing dirigidos, enumeración de cuentas admin y social engineering. El endpoint `POST /users` sí requiere `admin`, pero el `GET` no tiene esa verificación.

---

### A-03 — Documentación API (Swagger UI + spec JSON) accesible sin autenticación

**Categoría OWASP:** A05:2021 – Security Misconfiguration  
**Archivos:** `src/app/api/docs/route.ts` (completo), `src/app/api/docs/spec/route.ts` (completo)  
**Evidencia:**
```ts
// docs/route.ts — sin requireAuth
export function GET() {
  const html = `... SwaggerUIBundle({ url: '/api/docs/spec' ... }) ...`
  return new NextResponse(html, { ... })
}

// docs/spec/route.ts — sin requireAuth
export function GET() {
  const spec = generateSpec()
  return NextResponse.json(spec)
}
```
**Impacto real:**  
Cualquier persona en internet puede acceder a `/api/docs` y obtener el esquema completo del API: todos los endpoints, parámetros, esquemas de datos y flujos de autenticación. Esto reduce significativamente el trabajo de reconocimiento para un atacante. En producción, la documentación debería estar protegida o deshabilitada.

---

### A-04 — Recursos CDN externos sin Subresource Integrity (SRI)

**Categoría OWASP:** A08:2021 – Software and Data Integrity Failures  
**Archivo:** `src/app/api/docs/route.ts` · líneas 11, 14  
**Evidencia:**
```html
<link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
<script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
```
**Impacto real:**  
Sin atributos `integrity` (SRI), si `unpkg.com` es comprometido o sirve código malicioso, el navegador lo ejecutará sin ninguna verificación. Adicionalmente, `@5` no está fijado a un patch version exacto, por lo que una actualización automática podría introducir código roto o malicioso. Un atacante que comprometiera la CDN podría robar tokens JWT de usuarios que visiten la página de documentación.

---

### A-05 — Ausencia de cabeceras de seguridad HTTP críticas

**Categoría OWASP:** A05:2021 – Security Misconfiguration  
**Archivo:** `next.config.ts` · líneas 6–18  
**Evidencia:**
```ts
headers: [
  { key: 'Access-Control-Allow-Origin', value: FRONTEND_ORIGIN },
  { key: 'Access-Control-Allow-Methods', value: 'GET,POST,PATCH,DELETE,OPTIONS' },
  { key: 'Access-Control-Allow-Headers', value: 'Content-Type,Authorization' },
  { key: 'Access-Control-Allow-Credentials', value: 'true' },
  // ← Faltan: CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy
]
```
**Impacto real:**  
- Sin `Content-Security-Policy`: XSS en cualquier endpoint HTML (como la página de docs) puede ejecutar scripts arbitrarios.  
- Sin `Strict-Transport-Security`: no se fuerza HTTPS; posibles ataques de downgrade y MITM.  
- Sin `X-Frame-Options` / `frame-ancestors`: la UI es embebible en iframes para ataques de clickjacking.  
- Sin `X-Content-Type-Options: nosniff`: el navegador puede interpretar respuestas como tipos inesperados.

---

## MEDIO

---

### M-01 — Política de contraseñas insuficiente: mínimo 1 carácter

**Categoría OWASP:** A07:2021 – Identification and Authentication Failures  
**Archivo:** `src/schemas/user.ts` · línea 8  
**Evidencia:**
```ts
password: z.string().min(1, 'La contraseña es requerida'),
```
**Impacto real:**  
Un admin puede crear usuarios con contraseñas de 1 carácter (`a`, `1`, etc.). Combinado con la ausencia de rate limiting en el login (A-01), esto permite fuerza bruta trivial. NIST SP 800-63B recomienda mínimo 8 caracteres.

---

### M-02 — Parámetros de ruta `id` no validados como UUID antes de consultar la BD

**Categoría OWASP:** A03:2021 – Injection  
**Archivos:** `src/app/api/v1/tickets/[id]/route.ts` · línea 24`, `src/app/api/v1/audit/[ticketId]/route.ts` · línea 21`, y otros endpoints con `[id]` en la ruta  
**Evidencia:**
```ts
// tickets/[id]/route.ts
const { id } = await params          // id viene de la URL sin validación
const { data: ticket, error } = await supabase
  .from('tickets')
  .select(TICKET_SELECT)
  .eq('id', id)                       // ← id sin validar formato UUID
  .single()
```
**Impacto real:**  
Aunque PostgREST rechaza UUIDs malformados y el SDK retorna error (manejado), enviar cadenas arbitrarias a la base de datos es innecesario. Valores como `../../../../etc` u otras cadenas inusuales podrían provocar comportamientos inesperados en logging, métricas o futuras integraciones. Validar el formato UUID en el handler es defensa en profundidad y evita que basura llegue a la capa de datos.

---

### M-03 — Race condition (TOCTOU) en adquisición de lock de ticket

**Categoría OWASP:** A04:2021 – Insecure Design  
**Archivo:** `src/app/api/v1/tickets/[id]/lock/route.ts` · líneas 39–79  
**Evidencia:**
```ts
// Paso 1: leer si hay lock activo
const { data: activeLock } = await supabase
  .from('ticket_locks').select(LOCK_SELECT).eq('ticket_id', id).gt('expires_at', now).maybeSingle()

// [ventana de race condition]

// Paso 2: si no hay lock activo, crear (upsert)
const { data: newLock, error: upsertError } = await supabase
  .from('ticket_locks')
  .upsert({ ticket_id: id, user_id: user.sub, expires_at: lockExpiry() })
```
**Impacto real:**  
Entre el `maybeSingle()` (paso 1) y el `upsert()` (paso 2), dos usuarios pueden ejecutar concurrentemente el mismo flujo: ambos leen "sin lock activo", ambos hacen upsert, y uno sobrescribe el lock del otro silenciosamente. El sistema de bloqueo puede dejar de ser exclusivo bajo carga concurrente. Solución: usar una transacción atómica o un `INSERT ... ON CONFLICT DO NOTHING` con lógica de reintentos, o una RPC SQL que gestione el lock de forma atómica.

---

### M-04 — Logging de seguridad insuficiente: sin auditoría de fallos de autenticación/autorización

**Categoría OWASP:** A09:2021 – Security Logging and Monitoring Failures  
**Archivo:** `src/lib/response.ts` · línea 59  
**Evidencia:**
```ts
export function handleError(err: unknown): ReturnType<typeof apiError> {
  // ...
  console.error('[INTERNAL_ERROR]', err)  // ← solo se loguean errores internos (500)
  return apiError(500, 'INTERNAL_ERROR', 'Error inesperado del servidor')
}
```
**Impacto real:**  
Los eventos de seguridad más relevantes (credenciales incorrectas, tokens inválidos, accesos denegados 403) no se registran en ningún log estructurado. Sin esta información es imposible detectar ataques de fuerza bruta, patrones de enumeración de usuarios, o sesiones comprometidas. En caso de incidente, no habrá trazabilidad forense.

---

## BAJO

---

### B-01 — JWT de 8 horas sin mecanismo de revocación ni refresh token

**Categoría OWASP:** A07:2021 – Identification and Authentication Failures  
**Archivo:** `src/lib/auth.ts` · línea 11  
**Evidencia:**
```ts
.setExpirationTime('8h')
```
Y en logout:
```ts
// src/app/api/v1/auth/logout/route.ts:7
// JWT es stateless — la invalidación real ocurre en el cliente
return noContent()
```
**Impacto real:**  
Si un token es robado (XSS, man-in-the-middle), el atacante tiene acceso garantizado durante hasta 8 horas. No hay forma de invalidar el token del lado del servidor. Agregar una denylist de `jti` (JWT ID) en Redis/Supabase o usar refresh tokens de corta duración mitigaría el riesgo.

---

### B-02 — CORS con fallback a origen de desarrollo si `FRONTEND_ORIGIN` no está definida

**Categoría OWASP:** A05:2021 – Security Misconfiguration  
**Archivo:** `next.config.ts` · línea 3  
**Evidencia:**
```ts
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173'
```
**Impacto real:**  
Si `FRONTEND_ORIGIN` no se configura en el servidor de producción, la cabecera `Access-Control-Allow-Origin` apuntará a `http://localhost:5173`. Combinado con `Access-Control-Allow-Credentials: true`, esto podría permitir a páginas locales del atacante hacer peticiones autenticadas cross-origin en navegadores de prueba. El riesgo real en producción es bajo (un browser moderno bloquea credenciales a localhost desde un origen diferente), pero el comportamiento por defecto debería ser restrictivo, no permisivo.

---

### B-03 — Código de error idéntico para token ausente y token inválido

**Categoría OWASP:** A07:2021 – Identification and Authentication Failures  
**Archivo:** `src/lib/auth.ts` · líneas 23–24 y 30–31  
**Evidencia:**
```ts
// Token ausente
err.code = 'TOKEN_EXPIRED'    // ← misleading: el token no existía, no expiró
err.status = 401

// Token inválido/expirado
err.code = 'TOKEN_EXPIRED'    // ← mismo código para dos condiciones distintas
err.status = 401
```
**Impacto real:**  
El código `TOKEN_EXPIRED` se emite cuando el token directamente no está presente (`Authorization` header faltante). Aunque la diferencia es menor para la seguridad, el código incorrecto puede confundir al frontend haciéndole intentar un refresh innecesario cuando simplemente no hay sesión. No es una vulnerabilidad explotable, pero es un mal diseño de la respuesta de error.

---

## Conclusiones y prioridades

1. **Acción inmediata (antes de cualquier despliegue):** C-01 y C-02 — validar variables de entorno en startup y reemplazar `service_role` key por una key con privilegios mínimos donde sea posible.
2. **Antes de ir a producción:** A-01 (rate limiting en login), A-02 (proteger GET /users), A-03 (proteger documentación), A-05 (cabeceras de seguridad).
3. **Sprint siguiente:** M-01 a M-04 y B-01.
4. **Backlog:** B-02, B-03.
