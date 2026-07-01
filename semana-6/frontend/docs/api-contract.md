# API Contract — Mini Jira v1

**Versión:** 1.0  
**Fecha:** 2026-06-24  
**Fuentes:** `src/services/`, `src/types/index.ts`, `backlog.md`, `CLAUDE.md §6`

---

## Convenciones Globales

### Envelope de respuesta

Todas las respuestas usan el mismo envoltorio. En éxito `error` es `null`; en fallo `data` es `null`.

```json
// Éxito
{ "data": { ...recurso }, "error": null }

// Error
{ "data": null, "error": { "code": "TICKET_NOT_FOUND", "message": "Ticket con id 'abc' no existe" } }

// Error de validación (agrega campo opcional `field`)
{ "data": null, "error": { "code": "VALIDATION_ERROR", "message": "El título no puede superar 200 caracteres", "field": "titulo" } }
```

### Autenticación

Todas las rutas excepto `POST /api/v1/auth/login` requieren el header:

```
Authorization: Bearer <jwt>
```

JWT con TTL de 8 horas. El interceptor de Axios redirige a `/login` ante cualquier `401`.

### Prefijo base

```
/api/v1
```

El `baseURL` de Axios en el frontend (`VITE_API_BASE_URL`) apunta a la raíz del servidor; el prefijo `/api/v1` es responsabilidad del backend.

### Paginación

Sin paginación en v1. Los listados devuelven todos los recursos activos.

### Fechas y horas

Formato ISO 8601 UTC: `"2026-06-24T10:30:00.000Z"`.  
`fecha_vcto` se almacena como fecha sin hora: `"2026-06-30"` (`YYYY-MM-DD`).

### Tipos enumerados

| Tipo | Valores |
|---|---|
| `EstadoTicket` | `"por_hacer"` · `"en_progreso"` · `"review"` · `"listo"` |
| `PrioridadTicket` | `"alta"` · `"media"` · `"baja"` |
| `Rol` | `"admin"` · `"user"` |
| `Tema` | `"light"` · `"dark"` |

### Códigos de error HTTP

| HTTP | `code` | Cuándo |
|---|---|---|
| 400 | `BAD_REQUEST` | Payload malformado |
| 401 | `INVALID_CREDENTIALS` | Credenciales incorrectas en login |
| 401 | `TOKEN_EXPIRED` | JWT vencido o ausente |
| 403 | `FORBIDDEN` | Sin permisos para la acción |
| 404 | `NOT_FOUND` | Recurso inexistente |
| 409 | `CONFLICT` | Versión desactualizada (concurrencia optimista) |
| 422 | `VALIDATION_ERROR` | Datos fuera de reglas de negocio |
| 500 | `INTERNAL_ERROR` | Error inesperado del servidor |

---

## P0 — Autenticación y Ciclo de Vida del Ticket

> Bloquea el resto del sistema. Sin estos endpoints el frontend no arranca.

---

### Auth

---

#### `POST /api/v1/auth/login`

Autentica al usuario y devuelve un JWT con el perfil completo (incluyendo `tema` para inicializar el modo oscuro en el cliente).

**Auth requerida:** No

**Payload**

```json
{
  "email": "ana@company.com",
  "password": "s3cr3t"
}
```

| Campo | Tipo | Reglas |
|---|---|---|
| `email` | `string` | Requerido, formato email |
| `password` | `string` | Requerido |

**Response — 200 OK**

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

**Errores**

| HTTP | `code` | Condición |
|---|---|---|
| 401 | `INVALID_CREDENTIALS` | Email o contraseña incorrectos. Mensaje genérico; no revelar cuál campo falló. |
| 403 | `FORBIDDEN` | Cuenta con `activo: false`. |

---

#### `POST /api/v1/auth/logout`

Invalida el token en el servidor (blacklist o rotación de secreto por sesión si se implementa). El cliente elimina el token de `localStorage` independientemente del resultado.

**Auth requerida:** Sí

**Payload:** vacío

**Response — 204 No Content**

```json
{ "data": null, "error": null }
```

---

### Tickets

---

#### `GET /api/v1/tickets`

Devuelve todos los tickets **activos** (`archivado: false`) del sistema. El filtrado por estado, prioridad, asignado y etiqueta se realiza en el cliente (FilterState de uiStore).

**Auth requerida:** Sí (todos los roles)

**Parámetros de query:** ninguno

**Response — 200 OK**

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

**Notas de implementación**
- `asignado_a_usuario` y `creado_por_usuario` son joins inline (`id`, `nombre`, `email`); evitan una segunda llamada del cliente al abrir un ticket.
- `numero` es un entero secuencial por proyecto (para mostrar `#1`, `#2`…).

---

#### `GET /api/v1/tickets/:id`

Devuelve un ticket por ID, incluyendo joins de usuarios. Usado al abrir el `TicketModal` o al navegar al deep-link `/board?ticket=<uuid>`.

**Auth requerida:** Sí (todos los roles)

**Response — 200 OK**  
Mismo shape que un ítem del array en `GET /api/v1/tickets`.

**Errores**

| HTTP | `code` | Condición |
|---|---|---|
| 404 | `NOT_FOUND` | Ticket inexistente. |

---

#### `POST /api/v1/tickets`

Crea un nuevo ticket. El backend asigna `creado_por` desde el JWT; el estado inicial siempre es `"por_hacer"`.

**Auth requerida:** Sí (todos los roles)

**Payload**

```json
{
  "titulo": "Implementar drag & drop",
  "descripcion": "Usar @dnd-kit para mover tarjetas entre columnas.",
  "prioridad": "alta",
  "fecha_vcto": "2026-07-15",
  "etiquetas": ["Feature", "DnD"]
}
```

| Campo | Tipo | Reglas |
|---|---|---|
| `titulo` | `string` | Requerido; máx. 200 caracteres |
| `descripcion` | `string` | Opcional |
| `prioridad` | `PrioridadTicket` | Opcional; default `"media"` |
| `fecha_vcto` | `string` (`YYYY-MM-DD`) | Opcional |
| `etiquetas` | `string[]` | Opcional; máx. 5 elementos |

**Response — 201 Created**  
Ticket completo con joins (mismo shape que GET).

**Errores**

| HTTP | `code` | Condición |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `titulo` vacío o > 200 chars; `etiquetas` > 5. Incluye `field`. |

---

#### `PATCH /api/v1/tickets/:id`

Actualización parcial de un ticket. Cubre tres casos de uso del frontend con el mismo endpoint:
1. **Edición de campos** — título, descripción, prioridad, etiquetas, fecha_vcto
2. **Cambio de estado** — mover entre columnas del Kanban (incluyendo drag & drop)
3. **Archivado (soft-delete)** — `{ archivado: true, version }`

El campo `version` es **obligatorio** en todos los casos para la concurrencia optimista. El backend incrementa `version` en cada escritura exitosa.

**Auth requerida:** Sí

**Permisos por campo**

| Campo | `user` propio | `user` ajeno | `admin` |
|---|:---:|:---:|:---:|
| `titulo`, `descripcion` | ✅ | ❌ | ✅ |
| `estado` | ✅ | ❌ | ✅ |
| `asignado_a` | ❌ | ❌ | ✅ |
| `prioridad`, `fecha_vcto`, `etiquetas` | ✅ | ❌ | ✅ |
| `archivado: true` (archivar) | ✅ | ❌ | ✅ |
| `archivado: false` (restaurar) | ❌ | ❌ | ✅ |

**Payload (todos los campos son opcionales salvo `version`)**

```json
{
  "titulo": "Nuevo título",
  "descripcion": "Actualizada.",
  "estado": "en_progreso",
  "prioridad": "media",
  "asignado_a": "uuid-usuario",
  "fecha_vcto": "2026-08-01",
  "etiquetas": ["Backend"],
  "archivado": true,
  "version": 3
}
```

| Campo | Tipo | Reglas |
|---|---|---|
| `version` | `number` | **Requerido.** Debe coincidir con `version` actual en DB. |
| `titulo` | `string` | Opcional; máx. 200 chars |
| `descripcion` | `string \| null` | Opcional |
| `estado` | `EstadoTicket` | Opcional |
| `prioridad` | `PrioridadTicket` | Opcional |
| `asignado_a` | `string \| null` (UUID) | Opcional; solo admin |
| `fecha_vcto` | `string \| null` (`YYYY-MM-DD`) | Opcional |
| `etiquetas` | `string[]` | Opcional; máx. 5 |
| `archivado` | `boolean` | Opcional |

**Response — 200 OK**  
Ticket actualizado completo con joins.

**Errores**

| HTTP | `code` | Condición |
|---|---|---|
| 403 | `FORBIDDEN` | Usuario sin permisos sobre ese campo o ese ticket. |
| 404 | `NOT_FOUND` | Ticket inexistente. |
| 409 | `CONFLICT` | `version` del payload no coincide con la actual en DB. Mensaje exacto para el toast: `"El ticket fue modificado. Recarga y vuelve a guardar."` |
| 422 | `VALIDATION_ERROR` | `titulo` > 200 chars, `etiquetas` > 5. Incluye `field`. |

---

## P1 — Comentarios y Gestión de Usuarios

> Necesario para el MVP completo (HU-03) y para que el flujo admin funcione.

---

### Comentarios

---

#### `GET /api/v1/tickets/:id/comments`

Devuelve todos los comentarios de un ticket, ordenados por `creado_en` ascendente (cronológico).

**Auth requerida:** Sí (todos los roles)

**Response — 200 OK**

```json
{
  "data": [
    {
      "id": "uuid",
      "ticket_id": "uuid-ticket",
      "autor_id": "uuid-user",
      "cuerpo": "Revisé el diseño, hay un problema con el contraste.",
      "creado_en": "2026-06-24T11:00:00.000Z",
      "autor": { "id": "uuid-user", "nombre": "Carlos López" }
    }
  ],
  "error": null
}
```

**Errores**

| HTTP | `code` | Condición |
|---|---|---|
| 404 | `NOT_FOUND` | Ticket padre inexistente. |

---

#### `POST /api/v1/tickets/:id/comments`

Agrega un comentario al ticket. El backend asigna `autor_id` desde el JWT. Dispara la notificación por email al usuario asignado al ticket (HU-03) si el autor no es el propio asignado.

**Auth requerida:** Sí (todos los roles)

**Payload**

```json
{
  "cuerpo": "Revisé el diseño, hay un problema con el contraste."
}
```

| Campo | Tipo | Reglas |
|---|---|---|
| `cuerpo` | `string` | Requerido; máx. 2000 caracteres |

**Response — 201 Created**

```json
{
  "data": {
    "id": "uuid",
    "ticket_id": "uuid-ticket",
    "autor_id": "uuid-user",
    "cuerpo": "Revisé el diseño, hay un problema con el contraste.",
    "creado_en": "2026-06-24T11:05:00.000Z",
    "autor": { "id": "uuid-user", "nombre": "Carlos López" }
  },
  "error": null
}
```

**Errores**

| HTTP | `code` | Condición |
|---|---|---|
| 404 | `NOT_FOUND` | Ticket padre inexistente. |
| 422 | `VALIDATION_ERROR` | `cuerpo` vacío o > 2000 chars. Incluye `field: "cuerpo"`. |

---

#### `DELETE /api/v1/tickets/:id/comments/:commentId`

Elimina un comentario. Los `user` solo pueden borrar sus propios comentarios; los `admin` pueden borrar cualquiera.

**Auth requerida:** Sí

**Payload:** vacío

**Response — 204 No Content**

```json
{ "data": null, "error": null }
```

**Errores**

| HTTP | `code` | Condición |
|---|---|---|
| 403 | `FORBIDDEN` | `user` intentando borrar comentario ajeno. |
| 404 | `NOT_FOUND` | Ticket o comentario inexistente. |

---

### Usuarios

---

#### `GET /api/v1/users`

Devuelve todos los usuarios activos e inactivos. Usado en dos contextos:
1. **FilterBar / TicketForm** — para el selector de asignado (todos los roles lo consumen).
2. **AdminPage** — para la tabla de gestión.

**Auth requerida:** Sí (todos los roles)

**Response — 200 OK**

```json
{
  "data": [
    {
      "id": "uuid",
      "nombre": "Ana García",
      "email": "ana@company.com",
      "rol": "admin",
      "tema": "light",
      "activo": true,
      "creado_en": "2026-01-15T09:00:00.000Z"
    }
  ],
  "error": null
}
```

---

#### `POST /api/v1/users`

Crea un nuevo usuario. Solo accesible para `admin`.

**Auth requerida:** Sí (`admin`)

**Payload**

```json
{
  "nombre": "María Pérez",
  "email": "maria@company.com",
  "password": "p4ssw0rd",
  "rol": "user"
}
```

| Campo | Tipo | Reglas |
|---|---|---|
| `nombre` | `string` | Requerido |
| `email` | `string` | Requerido; único; formato email |
| `password` | `string` | Requerido; el backend hashea con bcrypt |
| `rol` | `Rol` | Requerido |

**Response — 201 Created**  
Usuario creado (sin campo `password` en la respuesta).

**Errores**

| HTTP | `code` | Condición |
|---|---|---|
| 403 | `FORBIDDEN` | Caller no es `admin`. |
| 409 | `CONFLICT` | Email ya registrado. |
| 422 | `VALIDATION_ERROR` | Campo faltante o formato inválido. Incluye `field`. |

---

#### `PATCH /api/v1/users/:id`

Actualización parcial de un usuario. En v1 el único caso de uso es activar / desactivar cuenta (`activo`). Solo `admin`.

**Auth requerida:** Sí (`admin`)

**Payload**

```json
{
  "activo": false
}
```

| Campo | Tipo | Reglas |
|---|---|---|
| `activo` | `boolean` | Requerido en v1 |

**Response — 200 OK**  
Usuario actualizado completo.

**Errores**

| HTTP | `code` | Condición |
|---|---|---|
| 403 | `FORBIDDEN` | Caller no es `admin`. |
| 404 | `NOT_FOUND` | Usuario inexistente. |

---

## P2 — Métricas y Preferencias de Perfil

> No bloquea el MVP, pero mejoran la experiencia del equipo.

---

### Métricas

---

#### `GET /api/v1/metrics/monthly`

Tickets creados agrupados por mes. Cubre los últimos 6 meses. Alimenta el `BarChartCard` del Dashboard.

**Auth requerida:** Sí (todos los roles)

**Response — 200 OK**

```json
{
  "data": [
    { "mes": "ene 26", "total": 3 },
    { "mes": "feb 26", "total": 5 },
    { "mes": "mar 26", "total": 4 },
    { "mes": "abr 26", "total": 7 },
    { "mes": "may 26", "total": 6 },
    { "mes": "jun 26", "total": 9 }
  ],
  "error": null
}
```

> `mes` usa formato `MMM YY` en locale `es-ES` para que el cliente no necesite reformatear.

---

#### `GET /api/v1/metrics/by-status`

Conteo de tickets activos agrupados por estado. Alimenta el `DonutChartCard` del Dashboard.

**Auth requerida:** Sí (todos los roles)

**Response — 200 OK**

```json
{
  "data": [
    { "estado": "por_hacer",  "total": 3 },
    { "estado": "en_progreso","total": 2 },
    { "estado": "review",     "total": 2 },
    { "estado": "listo",      "total": 2 }
  ],
  "error": null
}
```

> Solo incluye tickets con `archivado: false`.

---

### Perfil

---

#### `PATCH /api/v1/me`

Actualiza preferencias del usuario autenticado. En v1 el único campo editable es `tema`. El frontend llama a este endpoint desde `SettingsPage` tras actualizar el estado local de forma optimista.

**Auth requerida:** Sí (self)

**Payload**

```json
{
  "tema": "dark"
}
```

| Campo | Tipo | Reglas |
|---|---|---|
| `tema` | `Tema` | Requerido; `"light"` o `"dark"` |

**Response — 200 OK**

```json
{
  "data": {
    "id": "uuid",
    "nombre": "Ana García",
    "email": "ana@company.com",
    "rol": "admin",
    "tema": "dark",
    "activo": true,
    "creado_en": "2026-01-15T09:00:00.000Z"
  },
  "error": null
}
```

**Errores**

| HTTP | `code` | Condición |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `tema` con valor fuera de enum. Incluye `field: "tema"`. |

---

## Resumen de Endpoints

| # | Método | Ruta | Prioridad | Auth | Rol |
|---|---|---|---|---|---|
| 1 | POST | `/api/v1/auth/login` | P0 | No | — |
| 2 | POST | `/api/v1/auth/logout` | P0 | Sí | Todos |
| 3 | GET | `/api/v1/tickets` | P0 | Sí | Todos |
| 4 | GET | `/api/v1/tickets/:id` | P0 | Sí | Todos |
| 5 | POST | `/api/v1/tickets` | P0 | Sí | Todos |
| 6 | PATCH | `/api/v1/tickets/:id` | P0 | Sí | Owner / Admin |
| 7 | GET | `/api/v1/tickets/:id/comments` | P1 | Sí | Todos |
| 8 | POST | `/api/v1/tickets/:id/comments` | P1 | Sí | Todos |
| 9 | DELETE | `/api/v1/tickets/:id/comments/:commentId` | P1 | Sí | Owner / Admin |
| 10 | GET | `/api/v1/users` | P1 | Sí | Todos |
| 11 | POST | `/api/v1/users` | P1 | Sí | Admin |
| 12 | PATCH | `/api/v1/users/:id` | P1 | Sí | Admin |
| 13 | GET | `/api/v1/metrics/monthly` | P2 | Sí | Todos |
| 14 | GET | `/api/v1/metrics/by-status` | P2 | Sí | Todos |
| 15 | PATCH | `/api/v1/me` | P2 | Sí | Self |

---

## Dependencias entre Endpoints

```
login ──────────────────────────────────────────────► todos los demás

tickets/:id (PATCH: asignado_a) ──────────────────► notificación email
tickets/:id/comments (POST) ──────────────────────► notificación email

GET /users ────────────────────────────────────────► selector de asignado en TicketForm / FilterBar
```

---

## Fuera de Scope — v1

Los siguientes endpoints **no forman parte de este contrato** y no deben implementarse:

- `DELETE /api/v1/tickets/:id` — no existe eliminación permanente; solo archivado via PATCH
- `PUT` en cualquier recurso — solo PATCH (actualizaciones parciales)
- Endpoints de múltiples proyectos / boards
- Upload de archivos adjuntos
- WebSockets / Server-Sent Events
- Endpoint de contraseña (`PATCH /me/password`) — no hay flujo de cambio de contraseña en v1
- `GET /api/v1/tickets?archivado=true` — la vista de archivados está pendiente de spec

> Ver `CLAUDE.md §10 Out-of-Scope` para la lista completa.
