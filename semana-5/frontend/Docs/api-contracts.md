# API Contract — Mini-Jira

Contrato extraído del frontend (`semana-5/frontend`): `src/types/index.ts`, `src/store/` (slices), `src/hooks/useAuth.ts`, `src/hooks/useSocket.ts`, `src/api/client.ts`, páginas (`LoginPage`, `SignupPage`, `ProjectsPage`, `ProjectDetailPage`, `DashboardPage`) y componentes (`KanbanBoard`, `TaskModal`).

No existe backend todavía — este documento es el contrato a implementar.

## Convenciones

### Envelope

Basado en el tipo `ApiResponse<T>` ya definido en el frontend (`src/types/index.ts`):

```
Éxito:
{ "success": true, "data": T }

Éxito (listado paginado):
{ "success": true, "data": T[], "meta": { "total": number, "offset": number, "limit": number } }

Error:
{ "success": false, "error": "<código>", "message": "<detalle legible>" }

Error de validación (required/min/max), excepto login:
{ "success": false, "error": "validation_error", "message": "...", "fields": { "<campo>": "<motivo>" } }
```

Reglas de `fields`:
- Permitido en cualquier endpoint de creación/edición (signup, projects, tasks, sprints, tags, comments) para señalar campos requeridos o fuera de min/max.
- **Prohibido en `POST /auth/login`**: los errores de credenciales son siempre genéricos (`error: "invalid_credentials"`, sin `fields`) para evitar enumeración de usuarios/contraseñas.

### Rutas

REST anidado por recurso para colecciones (crear/listar bajo el padre). Operaciones sobre un item por su propio id van planas (no se repite la jerarquía completa):

- Colección: `/projects/{project_id}/tasks`
- Item: `/tasks/{task_id}` (no `/projects/{project_id}/tasks/{task_id}`)

### Paginación

`?offset=&limit=` en todos los listados. Metadata en el campo `meta` de la respuesta (ver envelope).

### Tags

`Task.tags` es `string[]` de **IDs** de `Tag` (no nombres libres), validados contra el catálogo del proyecto (`/projects/{project_id}/tags`).

---

## P0 — Flujos núcleo (login, navegación de proyectos, Kanban)

| Método | Ruta | Origen en frontend |
|---|---|---|
| POST | `/auth/signup` | `SignupPage.tsx` (TODO explícito, `SignupInput`) |
| POST | `/auth/login` | `LoginPage.tsx` (TODO explícito, `LoginInput`) — errores siempre genéricos, sin `fields` |
| POST | `/auth/refresh` | `api/client.ts` interceptor de 401 |
| GET | `/projects` | `ProjectsPage.tsx`, `DashboardPage.tsx` (listado) |
| GET | `/projects/{project_id}` | `ProjectDetailPage.tsx` (header) |
| GET | `/projects/{project_id}/tasks` | `KanbanBoard.tsx` — filtros de `filterSlice` (`sprint_id`, `assigned_to`, `status`, `priority`, `tags`) como query params |
| GET | `/tasks/{task_id}` | `TaskModal.tsx` al click en una tarjeta (hoy es un stub `{id} as Task`) |
| PATCH | `/tasks/{task_id}` | `TaskModal.tsx` `onSave` (edición de campos) y `KanbanBoard.tsx` `handleDragEnd` (cambio de `status` al soltar) |
| DELETE | `/tasks/{task_id}` | `TaskModal.tsx` `onDelete` (con confirm) |

## P1 — UI visible sin wiring, o tipos de input ya definidos en el frontend

| Método | Ruta | Origen en frontend |
|---|---|---|
| POST | `/auth/logout` | invalidación server-side del refresh token (cliente ya limpia `localStorage` en `authSlice.logout`) |
| POST | `/projects` | botón "Nuevo Proyecto" en `ProjectsPage.tsx` (no wireado), `CreateProjectInput` |
| PATCH | `/projects/{project_id}` | botón "Editar" / archivar proyecto (status `active` ↔ `archived`) |
| POST | `/projects/{project_id}/tasks` | botón "Agregar" / "Nueva Tarea" (`KanbanColumn.onAddTask`, `ProjectDetailPage`), `CreateTaskInput` |
| GET | `/projects/{project_id}/sprints` | `Sprint` type + stat "Sprint Activo" en Dashboard (hoy hardcodeado) |
| POST | `/projects/{project_id}/sprints` | `CreateSprintInput` |
| PATCH | `/sprints/{sprint_id}` | transición de `SprintStatus` (`planned` → `active` → `completed`) |
| GET | `/projects/{project_id}/tags` | `Tag` type (catálogo de tags por proyecto, ahora son los IDs referenciados en `Task.tags`) |
| POST | `/projects/{project_id}/tags` | creación de tag |
| GET | `/tasks/{task_id}/comments` | `Comment` type — sin sección de comentarios en `TaskModal.tsx` todavía |
| POST | `/tasks/{task_id}/comments` | `CreateCommentInput` |
| POST | `/comments/{comment_id}/like` | campos `likes_count` / `user_liked` en `Comment` |

## P2 — Inferido solo de modelos de datos / FKs / infraestructura no consumida

| Método | Ruta | Origen en frontend |
|---|---|---|
| GET | `/teams/{team_id}` | `team_id` referenciado en `User`, `Project`, sin página de equipo |
| GET | `/teams/{team_id}/members` | `Team.members: string[]` |
| GET | `/audit-logs?entity_type=&entity_id=` | `AuditLog` type, sin consumo en UI |
| WS (canal, no REST) | `task.created`, `task.updated`, `task.deleted`, `comment.added`, `sprint.updated`, `user.online`, `user.offline` | `useSocket.ts` implementado (auth JWT, reconexión) pero ningún componente lo usa aún |

---

## Descartado

- **`GET /auth/me`**: evaluado para rehidratar `user` al refrescar la página, descartado por ahora. La sesión depende solo del token persistido en `localStorage`.
