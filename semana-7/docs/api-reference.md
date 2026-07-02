# API Reference — Mini Jira v1

**Versión:** 1.0  
**Fecha:** 2026-07-01  
**Base URL:** `/api/v1`  
**Fuente:** `backend/api-contract.md`

---

## 1. Tabla de Endpoints

Todas las respuestas usan el envelope estándar:

```json
// Éxito
{ "data": { ...recurso }, "error": null }

// Error
{ "data": null, "error": { "code": "CODIGO_ERROR", "message": "Descripción del error" } }
```

Las fechas usan ISO 8601 UTC (`"2026-06-24T10:30:00.000Z"`); `fecha_vcto` usa `YYYY-MM-DD`.

---

### Auth

| Método | Ruta | Auth requerida | Body (campos) | Response | Status codes posibles |
|--------|------|:--------------:|---------------|----------|-----------------------|
| `POST` | `/api/v1/auth/login` | No | `email` (string, requerido), `password` (string, requerido) | `{ data: { token, user: { id, nombre, email, rol, tema, activo, creado_en } } }` | 200, 401, 403 |
| `POST` | `/api/v1/auth/logout` | Sí | vacío | `{ data: null, error: null }` | 204, 401 |

---

### Tickets

| Método | Ruta | Auth requerida | Body (campos) | Response | Status codes posibles |
|--------|------|:--------------:|---------------|----------|-----------------------|
| `GET` | `/api/v1/tickets` | Sí (todos los roles) | — | `{ data: Ticket[] }` — array de tickets activos con joins de usuarios | 200, 401 |
| `GET` | `/api/v1/tickets/:id` | Sí (todos los roles) | — | `{ data: Ticket }` — ticket completo con joins de usuarios | 200, 401, 404 |
| `POST` | `/api/v1/tickets` | Sí (todos los roles) | `titulo` (string, requerido, máx. 200 chars), `descripcion` (string, opcional), `prioridad` (PrioridadTicket, opcional, default `"media"`), `fecha_vcto` (YYYY-MM-DD, opcional), `etiquetas` (string[], opcional, máx. 5) | `{ data: Ticket }` — ticket creado completo con joins | 201, 401, 422 |
| `PATCH` | `/api/v1/tickets/:id` | Sí (owner / admin) | `version` (number, **requerido**), `titulo` (string, opcional), `descripcion` (string\|null, opcional), `estado` (EstadoTicket, opcional), `prioridad` (PrioridadTicket, opcional), `asignado_a` (UUID\|null, opcional, solo admin), `fecha_vcto` (YYYY-MM-DD\|null, opcional), `etiquetas` (string[], opcional, máx. 5), `archivado` (boolean, opcional) | `{ data: Ticket }` — ticket actualizado completo con joins | 200, 401, 403, 404, 409, 422 |

---

### Comentarios

| Método | Ruta | Auth requerida | Body (campos) | Response | Status codes posibles |
|--------|------|:--------------:|---------------|----------|-----------------------|
| `GET` | `/api/v1/tickets/:id/comments` | Sí (todos los roles) | — | `{ data: Comment[] }` — comentarios en orden cronológico ascendente | 200, 401, 404 |
| `POST` | `/api/v1/tickets/:id/comments` | Sí (todos los roles) | `cuerpo` (string, requerido, máx. 2000 chars) | `{ data: Comment }` — comentario creado con join de autor | 201, 401, 404, 422 |
| `DELETE` | `/api/v1/tickets/:id/comments/:commentId` | Sí (owner / admin) | vacío | `{ data: null, error: null }` | 204, 401, 403, 404 |

---

### Usuarios

| Método | Ruta | Auth requerida | Body (campos) | Response | Status codes posibles |
|--------|------|:--------------:|---------------|----------|-----------------------|
| `GET` | `/api/v1/users` | Sí (todos los roles) | — | `{ data: User[] }` — todos los usuarios (activos e inactivos) | 200, 401 |
| `POST` | `/api/v1/users` | Sí (admin) | `nombre` (string, requerido), `email` (string, requerido, único), `password` (string, requerido), `rol` (Rol, requerido) | `{ data: User }` — usuario creado sin campo `password` | 201, 401, 403, 409, 422 |
| `PATCH` | `/api/v1/users/:id` | Sí (admin) | `activo` (boolean, requerido en v1) | `{ data: User }` — usuario actualizado completo | 200, 401, 403, 404 |

---

### Métricas

> ⚠️ Pendiente de implementación. (Prioridad P2 — no bloquea el MVP)

| Método | Ruta | Auth requerida | Body (campos) | Response | Status codes posibles |
|--------|------|:--------------:|---------------|----------|-----------------------|
| `GET` | `/api/v1/metrics/monthly` | Sí (todos los roles) | — | `{ data: [{ mes: string, total: number }] }` — últimos 6 meses, formato `MMM YY` en locale `es-ES` | 200, 401 |
| `GET` | `/api/v1/metrics/by-status` | Sí (todos los roles) | — | `{ data: [{ estado: EstadoTicket, total: number }] }` — solo tickets con `archivado: false` | 200, 401 |

---

### Perfil

> ⚠️ Pendiente de implementación. (Prioridad P2 — no bloquea el MVP)

| Método | Ruta | Auth requerida | Body (campos) | Response | Status codes posibles |
|--------|------|:--------------:|---------------|----------|-----------------------|
| `PATCH` | `/api/v1/me` | Sí (self) | `tema` (Tema, requerido; `"light"` o `"dark"`) | `{ data: User }` — usuario actualizado completo | 200, 401, 422 |

---

## 2. Ejemplos curl — Endpoints P0

Los siguientes ejemplos corresponden únicamente a los endpoints marcados como **P0** en `api-contract.md`. Reemplaza `{token}` por el JWT obtenido tras el login y `{BASE_URL}` por la URL base del servidor.

---

### POST /api/v1/auth/login

Autentica al usuario y obtiene el JWT.

```bash
curl -X POST "{BASE_URL}/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "ana@company.com",
    "password": "s3cr3t"
  }'
```

**Respuesta exitosa (200 OK):**

```json
{
  "data": {
    "token": "<jwt>",
    "user": {
      "id": "uuid",
      "nombre": "Ana García",
      "email": "ana@company.com",
      "rol": "admin",
      "tema": "dark",
      "activo": true,
      "creado_en": "2026-01-15T09:00:00.000Z"
    }
  },
  "error": null
}
```

---

### POST /api/v1/auth/logout

Invalida el token en el servidor.

```bash
curl -X POST "{BASE_URL}/api/v1/auth/logout" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json"
```

**Respuesta exitosa (204 No Content):**

```json
{ "data": null, "error": null }
```

---

### GET /api/v1/tickets

Recupera todos los tickets activos del sistema.

```bash
curl -X GET "{BASE_URL}/api/v1/tickets" \
  -H "Authorization: Bearer {token}"
```

**Respuesta exitosa (200 OK):**

```json
{
  "data": [
    {
      "id": "uuid",
      "numero": 1,
      "titulo": "Diseñar pantalla de login",
      "descripcion": "Crear wireframes para la vista de autenticación.",
      "estado": "por_hacer",
      "prioridad": "alta",
      "asignado_a": null,
      "asignado_a_usuario": null,
      "creado_por": "uuid-user",
      "creado_por_usuario": { "id": "uuid", "nombre": "Ana García", "email": "ana@company.com" },
      "fecha_vcto": null,
      "etiquetas": ["UI", "Auth"],
      "archivado": false,
      "archivado_en": null,
      "creado_en": "2026-06-24T10:00:00.000Z",
      "actualizado_en": "2026-06-24T10:00:00.000Z",
      "version": 1
    }
  ],
  "error": null
}
```

---

### GET /api/v1/tickets/:id

Recupera un ticket por su ID.

```bash
curl -X GET "{BASE_URL}/api/v1/tickets/uuid-del-ticket" \
  -H "Authorization: Bearer {token}"
```

**Respuesta exitosa (200 OK):** mismo shape que un elemento del array de `GET /api/v1/tickets`.

---

### POST /api/v1/tickets

Crea un nuevo ticket. El estado inicial siempre es `"por_hacer"`.

```bash
curl -X POST "{BASE_URL}/api/v1/tickets" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "titulo": "Implementar drag & drop",
    "descripcion": "Usar @dnd-kit para mover tarjetas entre columnas.",
    "prioridad": "alta",
    "fecha_vcto": "2026-07-15",
    "etiquetas": ["Feature", "DnD"]
  }'
```

**Respuesta exitosa (201 Created):** ticket completo con joins (mismo shape que GET).

---

### PATCH /api/v1/tickets/:id

Actualiza parcialmente un ticket. El campo `version` es siempre obligatorio para concurrencia optimista.

**Ejemplo 1 — Cambiar estado (mover columna Kanban):**

```bash
curl -X PATCH "{BASE_URL}/api/v1/tickets/uuid-del-ticket" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "estado": "en_progreso",
    "version": 1
  }'
```

**Ejemplo 2 — Editar campos:**

```bash
curl -X PATCH "{BASE_URL}/api/v1/tickets/uuid-del-ticket" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "titulo": "Nuevo título del ticket",
    "prioridad": "media",
    "etiquetas": ["Backend"],
    "version": 2
  }'
```

**Ejemplo 3 — Archivar (soft-delete):**

```bash
curl -X PATCH "{BASE_URL}/api/v1/tickets/uuid-del-ticket" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "archivado": true,
    "version": 3
  }'
```

**Respuesta exitosa (200 OK):** ticket actualizado completo con joins.

---

## 3. Autenticación

Mini Jira utiliza **JWT (JSON Web Token)** con un TTL de **8 horas** para autenticar todas las peticiones a la API, excepto `POST /api/v1/auth/login`.

---

### Flujo completo JWT

#### Paso 1 — Login: obtener el token

Llama a `POST /api/v1/auth/login` con las credenciales del usuario. El servidor valida las credenciales, y si son correctas devuelve:

- **`token`** — el JWT firmado con TTL de 8 horas.
- **`user`** — el perfil completo del usuario (incluyendo `tema` para inicializar el modo oscuro en el cliente).

```
Cliente                          Servidor
  |                                  |
  |  POST /api/v1/auth/login         |
  |  { email, password }  ---------> |
  |                                  |  Valida credenciales
  |                                  |  Genera JWT (TTL 8h)
  |  200 OK                          |
  |  { token, user }  <------------- |
```

El token debe almacenarse en el cliente (por ejemplo en `localStorage`) para su uso en las siguientes peticiones.

**Errores posibles:**
- `401 INVALID_CREDENTIALS` — email o contraseña incorrectos (mensaje genérico; no se revela cuál campo falló).
- `403 FORBIDDEN` — cuenta con `activo: false`.

---

#### Paso 2 — Uso del token en requests

Todas las rutas protegidas requieren el header:

```
Authorization: Bearer <jwt>
```

El frontend incluye este header de forma automática a través del interceptor de Axios, que lo lee desde `localStorage` en cada petición.

```
Cliente                          Servidor
  |                                  |
  |  GET /api/v1/tickets             |
  |  Authorization: Bearer <jwt> --> |
  |                                  |  Verifica firma del JWT
  |                                  |  Extrae usuario del payload
  |  200 OK                          |
  |  { data: [...] }  <------------- |
```

**Error si el token es inválido o ha expirado:**
- `401 TOKEN_EXPIRED` — el interceptor de Axios captura este error y redirige automáticamente al usuario a `/login`.

---

#### Paso 3 — Expiración y refresh

El JWT tiene un TTL fijo de **8 horas**. En v1 **no existe un endpoint de refresh token**: cuando el token expira, el servidor devuelve `401 TOKEN_EXPIRED` y el interceptor de Axios redirige al usuario a la pantalla de login para que autentique nuevamente.

```
Cliente                          Servidor
  |                                  |
  |  GET /api/v1/tickets             |
  |  Authorization: Bearer <jwt> --> |
  |                                  |  JWT expirado
  |  401 TOKEN_EXPIRED  <----------- |
  |                                  |
  |  [Axios interceptor]             |
  |  Redirige a /login               |
```

El usuario debe iniciar sesión de nuevo para obtener un token fresco.

---

#### Paso 4 — Logout: invalidar el token

Llama a `POST /api/v1/auth/logout` para invalidar el token en el servidor (mediante blacklist o rotación de secreto por sesión, según la implementación backend). El cliente elimina el token de `localStorage` independientemente del resultado del servidor.

```
Cliente                          Servidor
  |                                  |
  |  POST /api/v1/auth/logout        |
  |  Authorization: Bearer <jwt> --> |
  |                                  |  Invalida token en servidor
  |  204 No Content  <-------------- |
  |                                  |
  |  [Cliente]                       |
  |  Elimina token de localStorage   |
  |  Redirige a /login               |
```

---

### Resumen del flujo

```
1. POST /auth/login  →  obtener { token }
2. Almacenar token en localStorage
3. Incluir "Authorization: Bearer {token}" en cada request
4. Si 401 TOKEN_EXPIRED  →  volver al paso 1 (re-login)
5. POST /auth/logout  →  invalida token + limpiar localStorage
```

---

### Tipos enumerados de referencia

| Tipo | Valores |
|------|---------|
| `EstadoTicket` | `"por_hacer"` · `"en_progreso"` · `"review"` · `"listo"` |
| `PrioridadTicket` | `"alta"` · `"media"` · `"baja"` |
| `Rol` | `"admin"` · `"user"` |
| `Tema` | `"light"` · `"dark"` |

---

### Códigos de error HTTP globales

| HTTP | `code` | Cuándo |
|------|--------|--------|
| 400 | `BAD_REQUEST` | Payload malformado |
| 401 | `INVALID_CREDENTIALS` | Credenciales incorrectas en login |
| 401 | `TOKEN_EXPIRED` | JWT vencido o ausente |
| 403 | `FORBIDDEN` | Sin permisos para la acción |
| 404 | `NOT_FOUND` | Recurso inexistente |
| 409 | `CONFLICT` | Versión desactualizada (concurrencia optimista) |
| 422 | `VALIDATION_ERROR` | Datos fuera de reglas de negocio |
| 500 | `INTERNAL_ERROR` | Error inesperado del servidor |
