# Fase 1 — MVP (3 semanas)

**Proyecto:** Mini Jira  
**Estado:** Pendiente de inicio  
**Fecha de referencia:** 2026-06-22  

---

## Objetivo

Entregar un tablero Kanban funcional con autenticación, gestión de tickets, notificaciones por email y dashboard de métricas. El sistema debe soportar 10 usuarios simultáneos sin degradación.

---

## Semanas y Bloques de Trabajo

### Semana 1 — Core: Auth + Tickets + Board

| # | Tarea | Capa | Historia |
|---|-------|------|---------|
| 1.1 | Schema Prisma: `User`, `Ticket`, `Comentario` + primera migration | Backend | HU-01, HU-02 |
| 1.2 | Endpoints de auth: `POST /auth/login`, `POST /auth/logout` | Backend | HU-01 |
| 1.3 | JWT middleware + guards de rol (`admin` / `user`) | Backend | HU-01 |
| 1.4 | CRUD de tickets: `GET /tickets`, `POST /tickets`, `PATCH /tickets/:id`, control de versión (409) | Backend | HU-02, EC-01 |
| 1.5 | `authStore` (Zustand) + `LoginPage` + `ProtectedRoute` | Frontend | HU-01 |
| 1.6 | `KanbanBoard` + `KanbanColumn` + `TicketCard` (solo lectura) | Frontend | HU-02 |
| 1.7 | `TicketModal` + `TicketForm` con validaciones (título, 5 etiquetas, 409) | Frontend | HU-02, EC-02 |
| 1.8 | `FilterBar`: filtro por estado, prioridad, asignado, etiqueta, fecha | Frontend | HU-02 |
| 1.9 | Drag & drop entre columnas (`@dnd-kit`) | Frontend | HU-02 |

**Criterio de salida semana 1:** Un usuario puede hacer login, ver el board, crear un ticket, moverlo entre columnas y archivar el propio.

---

### Semana 2 — Comentarios + Permisos + Notificaciones

| # | Tarea | Capa | Historia |
|---|-------|------|---------|
| 2.1 | Endpoints de comentarios: `GET /tickets/:id/comments`, `POST`, `PATCH`, `DELETE` | Backend | HU-03 |
| 2.2 | Lógica de permisos en backend (middleware por endpoint) | Backend | HU-02 |
| 2.3 | Servicio de email (Nodemailer): trigger asignación + trigger comentario | Backend | HU-03 |
| 2.4 | `CommentList`, `CommentItem`, `CommentForm` en `TicketModal` | Frontend | HU-03 |
| 2.5 | Implementación completa de `utils/permissions.ts` | Frontend | HU-02 |
| 2.6 | Restricciones de UI por rol (botones `disabled`/`hidden`) | Frontend | HU-02 |
| 2.7 | `uiStore`: toasts, modal activo, filtros | Frontend | HU-02 |
| 2.8 | `AdminPage`: gestión de usuarios (crear, activar/desactivar) | Frontend | HU-01 |
| 2.9 | Deep-link `/board?ticket=<uuid>` desde email | Frontend | HU-03 |

**Criterio de salida semana 2:** Un admin puede asignar un ticket, el asignado recibe email, puede comentar y el creador no recibe notificación si no es el asignado.

---

### Semana 3 — Dashboard + Modo Oscuro + Pulido

| # | Tarea | Capa | Historia |
|---|-------|------|---------|
| 3.1 | Endpoint de métricas: tickets cerrados por mes (últimos 6) + distribución por estado | Backend | PRD §7 |
| 3.2 | `DashboardPage`: `BarChartCard` (Recharts) + `DonutChartCard` | Frontend | PRD §7 |
| 3.3 | `SettingsPage`: toggle de tema (light/dark) + persistencia en `User.tema` | Frontend | PRD §2-F10 |
| 3.4 | `PATCH /users/me/tema` + sincronización con `authStore` | Backend + Frontend | PRD §2-F10 |
| 3.5 | Variantes `dark:` en todos los componentes | Frontend | PRD §2-F10 |
| 3.6 | `NotFoundPage` + manejo de errores globales | Frontend | — |
| 3.7 | Tests obligatorios (ver §7 CLAUDE.md) | Frontend | EC-01, EC-02 |
| 3.8 | Docker Compose para dev (PostgreSQL + backend + frontend) | Infra | — |
| 3.9 | Revisión DoD: checklist de criterios de aceptación del PRD §10 | QA | — |

**Criterio de salida semana 3:** Todos los criterios del PRD §10 marcados como completados.

---

## Criterios de Aceptación (DoD — PRD §10)

- [ ] Un usuario puede registrarse e iniciar sesión con email y contraseña
- [ ] Un usuario puede crear un ticket con todos los campos definidos en el modelo
- [ ] El board muestra columnas: `Por Hacer`, `En Progreso`, `Review`, `Listo`
- [ ] Un admin puede asignar un ticket a cualquier usuario
- [ ] Al archivar un ticket, este desaparece del board pero persiste en base de datos
- [ ] Un usuario recibe email al serle asignado un ticket
- [ ] El dashboard muestra tickets cerrados por mes (últimos 6 meses)
- [ ] El modo oscuro persiste entre sesiones
- [ ] Ante edición concurrente, el sistema devuelve 409 y la UI muestra el aviso correcto
- [ ] El sistema es funcional con hasta 10 usuarios simultáneos sin degradación

---

## Reglas de Negocio Críticas a Respetar

### Concurrencia optimista (EC-01)
- `TicketModal` guarda `ticket.version` al abrir
- Todo `PATCH /tickets/:id` incluye `version` en payload
- En 409: mostrar Toast `"Alguien más editó este ticket mientras trabajabas. Recarga para ver los cambios y vuelve a guardar."` — **sin resetear el formulario**

### Archivado (HU-02)
- Botón en UI: **"Eliminar"** → acción real: `PATCH { archivado: true, version }`
- Tickets archivados: nunca aparecen en el board ni en filtros
- Solo `admin` puede desarchivar

### Permisos — caso especial
- Un `user` puede cambiar el estado de un ticket que tiene **asignado** aunque no sea el creador (decisión explícita PRD §4)
- Centralizado en `utils/permissions.ts`, función `canChangeEstado`

### Sesión expirada
- Interceptor Axios en `401` → `authStore.logout()` → redirect a `/login` → Toast: `"Tu sesión expiró. Inicia sesión nuevamente."`

---

## Validaciones de Formulario (EC-02)

| Campo | Regla |
|-------|-------|
| `titulo` | Requerido; máx. 200 chars; contador visible `"X / 200"` |
| `etiquetas` | Máx. 5; input deshabilitado al llegar al límite |
| `comentario.cuerpo` | Requerido; máx. 2000 chars con contador; botón "Publicar" deshabilitado si vacío |

---

## Tests Obligatorios (Semana 3)

| Módulo | Qué probar |
|--------|-----------|
| `utils/permissions.ts` | Toda la matriz de permisos |
| `utils/dateFormat.ts` | Formatos de fecha correctos |
| `TicketForm` | Título vacío, título >200 chars, 6ª etiqueta bloqueada |
| `CommentForm` | Publicar comentario vacío bloqueado |
| `authStore` | `login` guarda token; `logout` limpia estado |
| `ProtectedRoute` | Sin token → `/login`; `user` en `/admin` → `/board` |
| `TicketModal` — 409 | Toast correcto; formulario no se resetea |

---

## Out-of-Scope (v1) — No implementar

- Múltiples proyectos o boards
- Adjuntos en tickets
- WebSockets / notificaciones en tiempo real
- @menciones en comentarios
- Métricas por usuario individual
- Reportes PDF/Excel
- SSO / Google Workspace
- API pública
- Eliminación permanente de datos
