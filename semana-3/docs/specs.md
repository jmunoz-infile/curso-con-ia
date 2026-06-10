# PRD — Mini Jira (Herramienta Interna de Gestión)

**Versión:** 1.0  
**Fecha:** 2026-06-03  
**Stakeholders:** Laura (PO), Marcos (Tech Lead), Sofía (Dev Junior), Roberto (PM)  
**Plazo objetivo:** 3 semanas desde kick-off  
**Usuarios objetivo:** 10 personas internas  

---

## Contexto

Herramienta interna de gestión de tareas para un equipo de 10 personas. Sustituye el uso informal de herramientas externas. No es un producto de cara al público; la escala es pequeña y conocida.

---

## In-Scope

### 1. Autenticación y Roles

- Login con email y contraseña (credenciales propias del sistema, sin SSO en v1).
- Dos roles únicos:

| Rol | Capacidades |
|---|---|
| **Admin** | Todas las acciones sobre cualquier ticket. Gestionar usuarios (crear, desactivar). Gestionar catálogo de etiquetas. |
| **Usuario** | Crear tickets. Editar y archivar únicamente sus propios tickets. Comentar en cualquier ticket. Cambiar estado de tickets que tiene asignados. |

- Un admin inicial creado por seed en el despliegue.

### 2. Tickets

**Campos obligatorios al crear:**

| Campo | Tipo | Notas |
|---|---|---|
| Título | Texto corto (máx. 120 chars) | Requerido |
| Descripción | Texto largo (Markdown) | Opcional |
| Estado | Enum | Ver estados §2.1 |
| Prioridad | Enum: Baja / Media / Alta | Por defecto: Media |
| Asignado a | FK usuario (uno solo) | Opcional al crear |
| Etiquetas | Multiselect del catálogo | Opcional |

**Campos generados por el sistema:**

- `created_by`, `created_at`, `updated_at`, `version` (entero, para control de concurrencia).

#### 2.1 Estados

```
Por hacer → En progreso → En revisión → Listo
```

Cuatro estados. "Bloqueado" queda fuera de v1 (ver Out-Scope). Solo el asignado o un admin puede mover un ticket entre estados.

#### 2.2 Archivado ("Eliminar")

- El botón en la UI se llama **"Archivar"** (no "Eliminar") para evitar ambigüedad.
- Los tickets archivados desaparecen de la vista principal pero son accesibles desde un filtro explícito "Mostrar archivados".
- Solo el creador o un admin puede archivar.
- Los tickets archivados no cuentan como "Listo" en el dashboard; tienen su propia categoría.
- Solo un admin puede restaurar un ticket archivado.

#### 2.3 Concurrencia

Se aplica **bloqueo optimista**:

- Cada ticket tiene un campo `version` (entero).
- Al guardar, el cliente envía la versión que tenía al abrir.
- Si la versión del servidor es mayor, la API devuelve `409 Conflict`.
- La UI muestra: *"Este ticket fue modificado por [nombre] mientras lo editabas. Recarga para ver los cambios."*
- No se hace merge automático; el usuario decide qué guardar.

### 3. Filtros y Búsqueda

Vista principal con filtros combinables:

- Estado (multiselect)
- Prioridad (multiselect)
- Asignado a (select usuario)
- Etiquetas (multiselect)
- Fecha de creación (rango: desde / hasta)
- Creado por (select usuario)

Búsqueda de texto libre sobre título y descripción.

### 4. Tablero Kanban

- Vista de columnas: **Por hacer | En progreso | En revisión | Listo**
- Drag & drop para mover tickets entre columnas (equivale a cambiar estado).
- Vista alternativa de lista para los filtros.

### 5. Comentarios

- Cualquier usuario autenticado puede comentar en cualquier ticket.
- Soporte Markdown básico en comentarios.
- El autor de un comentario puede editarlo o borrarlo. Un admin puede borrar cualquier comentario.
- Se registra `edited_at` si un comentario fue modificado.

### 6. Notificaciones por Email

Eventos que disparan email al destinatario:

| Evento | Destinatario |
|---|---|
| Ticket asignado a ti | Usuario asignado |
| Mencionado en comentario con `@usuario` | Usuario mencionado |
| Comentario nuevo en ticket que creaste | Creador del ticket |

- Plantillas HTML simples, sin branding elaborado en v1.
- Servicio: **Resend** (tier gratuito cubre el volumen de 10 usuarios).
- El usuario puede desactivar sus notificaciones desde su perfil.

### 7. Dashboard de Métricas

Panel visible para todos, editable solo por admin:

- Tickets creados vs. cerrados por mes (gráfica de barras).
- Distribución actual por estado (gráfica de dona).
- Top 5 usuarios por tickets cerrados en el mes.
- Filtro de rango de fechas para todas las gráficas.

Los datos se calculan en el momento de la consulta (sin capa de analytics separada en v1).

### 8. Diseño y UX

- Estética minimalista: fondo blanco, tipografía sans-serif, sombras suaves, espaciado generoso.
- Librería de componentes: **shadcn/ui** sobre Tailwind CSS.
- Responsive (desktop-first; tablet usable, móvil no es objetivo de v1).
- Sin modo oscuro en v1 (ver Out-Scope).

---

## Out-Scope (v1)

| Funcionalidad | Razón de exclusión |
|---|---|
| Modo oscuro | Coste de implementación desproporcionado al valor; candidato natural para v1.1 |
| Estado "Bloqueado" | Añade lógica de dependencias entre tickets no definida; riesgo de deuda técnica |
| SSO / OAuth con cuentas de empresa | Requiere integración con directorio corporativo fuera del alcance actual |
| Edición colaborativa en tiempo real (WebSockets) | El bloqueo optimista cubre el riesgo con menor complejidad |
| Adjuntos de archivos en tickets | Requiere almacenamiento de objetos (S3/similar); fuera del alcance de 3 semanas |
| Sub-tickets o jerarquías | Modelo de datos significativamente más complejo |
| Integraciones externas (Slack, GitHub, etc.) | Sin requerimiento explícito del negocio |
| API pública | Solo consumo interno desde el frontend |
| Exportación a CSV/Excel | Fuera del alcance; el dashboard cubre la necesidad de reporte |
| Aplicación móvil nativa | Equipo y plazo no lo permiten |

---

## Stack Tecnológico

### Frontend

| Capa | Tecnología | Justificación |
|---|---|---|
| Framework | **React 18** + Vite | Acordado por el equipo; ecosistema maduro |
| Estilos | **Tailwind CSS** | Velocidad de desarrollo, consistencia |
| Componentes | **shadcn/ui** | Accesible, sin dependencia de versión externa |
| Gráficas | **Recharts** | Ligero, integración nativa con React |
| Estado global | **Zustand** | Mínimo boilerplate para escala de 10 usuarios |
| Routing | **React Router v6** | Estándar para SPAs en React |
| Drag & drop | **@dnd-kit/core** | Moderno, accesible, sin dependencias pesadas |

### Backend

| Capa | Tecnología | Justificación |
|---|---|---|
| Runtime | **Node.js 20 LTS** | Acordado por el equipo |
| Framework | **Fastify** | Más rápido que Express; schema validation integrado |
| ORM | **Prisma** | Type-safe, migraciones automáticas, facilita cambios de schema |
| Autenticación | **JWT** (access + refresh token) | Sin estado en servidor; simple para 10 usuarios |
| Validación | **Zod** | Compartible con el frontend |
| Email | **Resend SDK** | Simple, tier gratuito suficiente |

### Base de Datos

| Componente | Tecnología | Justificación |
|---|---|---|
| Base de datos | **PostgreSQL 15** | Relacional (acordado por Marcos); robusto para lógica de estados y permisos |
| Migraciones | **Prisma Migrate** | Integrado con el ORM |

### Infraestructura

| Componente | Tecnología |
|---|---|
| Contenedores | Docker + Docker Compose (desarrollo y producción) |
| Hosting API + DB | **Railway** o servidor interno (a definir con Roberto) |
| Hosting Frontend | **Vercel** o mismo servidor vía Nginx |
| Variables de entorno | `.env` con validación Zod al arranque |

---

## Modelo de Datos (Esquema Simplificado)

```
User          { id, name, email, password_hash, role, notifications_enabled, created_at }
Tag           { id, name, color }
Ticket        { id, title, description, status, priority, version,
                created_by → User, assigned_to → User?,
                created_at, updated_at, archived_at? }
TicketTag     { ticket_id → Ticket, tag_id → Tag }
Comment       { id, ticket_id → Ticket, author_id → User,
                body, created_at, edited_at? }
Mention       { id, comment_id → Comment, user_id → User }
```

---

## Riesgos y Decisiones Pendientes

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Plazo de 3 semanas con este alcance | Alto | Priorizar tickets + estados + auth en semana 1; notificaciones y dashboard en semana 3 |
| Notificaciones de email no testeadas en producción | Medio | Configurar Resend en desarrollo desde el día 1, no al final |
| Schema de BD cambia tras iniciar desarrollo | Alto | Validar modelo de datos con Laura antes del lunes |
| Definición de "En revisión" no clara para el equipo | Medio | Aclarar en la primera sesión de desarrollo: quién aprueba el paso a "Listo" |

---

## Criterios de Aceptación para v1

- [ ] Un admin puede crear, editar, archivar y restaurar cualquier ticket.
- [ ] Un usuario solo puede editar/archivar sus propios tickets.
- [ ] El tablero Kanban muestra las 4 columnas y permite drag & drop.
- [ ] El conflicto de concurrencia muestra mensaje de error claro al usuario.
- [ ] Los filtros combinados devuelven resultados correctos.
- [ ] Se envía email al asignar un ticket y al mencionar con `@`.
- [ ] El dashboard muestra datos reales del mes en curso.
- [ ] El sistema soporta 10 usuarios concurrentes sin degradación visible.
