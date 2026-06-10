# Plan de Pruebas — Mini Jira MVP

**Versión:** 1.0
**Fecha:** 2026-06-03
**Rol:** QA Lead Senior
**Basado en:** PRD Mini Jira v1.0 · prd_hu.md · prd_edge_cases.md

---

## 1. Alcance y Objetivos

**Objetivo:** Verificar que los criterios de aceptación definidos en `prd_hu.md` y `prd_edge_cases.md` se cumplen antes del despliegue a producción.

**En scope:** HU-01, HU-02, HU-03, EC-01, EC-02.
**Fuera de scope:** notificaciones email (cobertura separada), dashboard de métricas, exportación.

---

## 2. Estrategia de Pruebas

| Capa | Tipo | Herramienta | Cobertura objetivo |
|---|---|---|---|
| API / Backend | Integración | Vitest + Supertest | 90 % rutas críticas |
| Frontend | Componentes | Vitest + Testing Library | 80 % componentes de ticket y auth |
| Flujos completos | E2E | Playwright | 100 % escenarios Gherkin del backlog |
| Concurrencia | Carga puntual | k6 | 10 usuarios simultáneos sin degradación |

**Principio guía:** los escenarios Gherkin son la fuente de verdad. Cada `Scenario` del backlog tiene al menos un test case numerado en este plan.

---

## 3. Casos de Prueba

### HU-01 · Autenticación y control de roles

| ID | Scenario origen | Tipo | Descripción | Resultado esperado |
|---|---|---|---|---|
| TC-01 | HU-01 · Acceso usuario | E2E | Login con credenciales válidas de rol Usuario | Redirige al tablero; token JWT válido en cookie/header |
| TC-02 | HU-01 · Acceso admin | E2E | Login con credenciales válidas de rol Admin | Acceso total; menú de administración visible |
| TC-03 | HU-01 · Credenciales inválidas | Integración | POST /auth/login con contraseña incorrecta | 401; mensaje genérico sin indicar qué campo falló |
| TC-04 | HU-01 · Credenciales inválidas | Integración | POST /auth/login con email inexistente | 401; mismo mensaje genérico que TC-03 |
| TC-05 | HU-01 · Cuenta desactivada | Integración | Login con cuenta marcada `active = false` | 401; acceso denegado aunque credenciales sean correctas |
| TC-06 | HU-01 · Sesión expirada | Integración | Request con access token expirado sin refresh | 401; cliente debe redirigir a login |
| TC-07 | HU-01 · Refresh token | Integración | Request con access token expirado + refresh válido | Nuevo access token emitido; sesión continúa |

---

### HU-02 · Ciclo de vida de un ticket

| ID | Scenario origen | Tipo | Descripción | Resultado esperado |
|---|---|---|---|---|
| TC-08 | HU-02 · Creación | Integración | POST /tickets con título, estado y prioridad válidos | 201; ticket persiste con `created_by`, `created_at`, `version = 1` |
| TC-09 | HU-02 · Creación | E2E | Usuario crea ticket desde formulario UI | Ticket aparece en vista principal sin recargar página |
| TC-10 | HU-02 · Edición propia | Integración | PATCH /tickets/:id por el creador | 200; `updated_at` actualizado; `version` incrementado |
| TC-11 | HU-02 · Edición ajena (usuario) | Integración | PATCH /tickets/:id por usuario no creador ni asignado | 403; ticket sin cambios |
| TC-12 | HU-02 · Edición ajena (admin) | Integración | PATCH /tickets/:id por admin sobre ticket ajeno | 200; cambios persistidos correctamente |
| TC-13 | HU-02 · Concurrencia | Integración | Dos PATCH simultáneos sobre la misma versión | Primero: 200. Segundo: 409 con nombre del usuario que guardó antes |
| TC-14 | HU-02 · Concurrencia | E2E | UI recibe 409 | Muestra banner: *"Este ticket fue modificado por [nombre] mientras lo editabas. Recarga para ver los cambios."* |
| TC-15 | HU-02 · Archivado propio | Integración | DELETE /tickets/:id (archivado) por el creador | 200; `archived_at` seteado; no aparece en GET /tickets por defecto |
| TC-16 | HU-02 · Archivado | E2E | Filtro "Mostrar archivados" activado | Tickets archivados visibles; no cuentan en columna "Listo" del dashboard |
| TC-17 | HU-02 · Restauración | Integración | PATCH /tickets/:id/restore por usuario sin rol Admin | 403 |
| TC-18 | HU-02 · Restauración | Integración | PATCH /tickets/:id/restore por Admin | 200; `archived_at` null; ticket visible en vista principal |

---

### HU-03 · Tablero Kanban y transiciones de estado

| ID | Scenario origen | Tipo | Descripción | Resultado esperado |
|---|---|---|---|---|
| TC-19 | HU-03 · Visualización | E2E | Usuario accede al tablero con tickets en los 4 estados | Cada ticket en su columna correcta; columnas visibles sin scroll horizontal en 1280px |
| TC-20 | HU-03 · Drag & drop asignado | E2E | Asignado arrastra ticket de "Por hacer" a "En progreso" | Estado actualizado en DB; columna origen pierde la card; columna destino la recibe |
| TC-21 | HU-03 · Drag & drop no asignado | E2E | Usuario sin asignación arrastra ticket ajeno | Card vuelve a su columna original; sin cambio en DB |
| TC-22 | HU-03 · Admin mueve cualquier ticket | Integración | PATCH /tickets/:id con nuevo estado por Admin | 200 independientemente del asignado |
| TC-23 | HU-03 · Persistencia tras recarga | E2E | Tras mover un ticket, usuario recarga la página | Ticket permanece en la columna destino |

---

### EC-01 · Edición concurrente con archivado simultáneo

| ID | Scenario origen | Tipo | Descripción | Resultado esperado |
|---|---|---|---|---|
| TC-24 | EC-01 · Archivado mientras se edita | Integración | Usuario A tiene version=5; admin archiva; Usuario A hace PATCH con version=5 | 409; mensaje específico de archivado; cambios de A descartados |
| TC-25 | EC-01 · Estado en ticket archivado | Integración | PATCH de estado sobre ticket con `archived_at` no null | 422 o 409; ticket no sale de estado archivado |
| TC-26 | EC-01 · Kanban con ticket archivado | E2E | Ticket archivado no aparece en ninguna columna del tablero | Tablero no lo renderiza; no es arrastrable |
| TC-27 | EC-01 · Restauración tras conflicto | Integración | Admin restaura ticket que fue archivado durante edición concurrente | Ticket vuelve al último estado persistido antes de archivarse; `version` intacta |

---

### EC-02 · Validación de entradas en límites y campos nulos

| ID | Scenario origen | Tipo | Descripción | Datos de entrada | Resultado esperado |
|---|---|---|---|---|---|
| TC-28 | EC-02 · Título vacío | Integración | POST /tickets con `title: ""` | `""` | 422; campo `title` en error |
| TC-29 | EC-02 · Título solo espacios | Integración | POST /tickets con `title: "   "` | `"   "` | 422; no se crea el ticket |
| TC-30 | EC-02 · Título 120 chars | Integración | POST /tickets con título de exactamente 120 chars | String de 120 'a' | 201; ticket creado |
| TC-31 | EC-02 · Título 121 chars | Integración | POST /tickets con título de 121 chars | String de 121 'a' | 422; campo `title` en error |
| TC-32 | EC-02 · Asignado inexistente | Integración | POST /tickets con `assigned_to: 99999` | ID no existente | 422; campo `assigned_to` en error |
| TC-33 | EC-02 · Asignado desactivado | Integración | POST /tickets con ID de usuario desactivado | ID de cuenta `active=false` | 422; usuario no seleccionable |
| TC-34 | EC-02 · Asignado desactivado UI | E2E | Dropdown "Asignado a" en formulario de creación | — | Usuario desactivado no aparece en la lista |

---

## 4. Criterios de Entrada y Salida

**Entrada** (requisitos para iniciar ejecución):
- Build del backend desplegado en entorno de staging con DB semilla.
- Build del frontend apuntando a staging.
- Cuenta admin seed creada (`admin@minijira.internal`).
- Variables de entorno de Resend configuradas en modo sandbox.

**Salida** (requisitos para aprobar el ciclo):
- 100 % de casos TC marcados como Pass o Waived con justificación documentada.
- Cero fallos en TC-03, TC-04, TC-05 (seguridad de autenticación).
- Cero fallos en TC-13, TC-24 (integridad de concurrencia).
- Cobertura E2E de los 4 flujos Gherkin principales sin flakiness en 3 ejecuciones consecutivas.

---

## 5. Riesgos del Plan

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| Flakiness en tests de drag & drop (Playwright + dnd-kit) | Alta | Medio | Usar `page.mouse` con coordenadas fijas; retry x2 antes de marcar fallo |
| Difícil reproducir condición de carrera en TC-13/TC-24 | Media | Alto | Usar transacciones con delay artificial (`pg_sleep`) solo en entorno de test |
| Entorno de staging no disponible antes del ciclo | Baja | Alto | Definir fecha de freeze de infraestructura con Roberto al inicio de semana 2 |
| Validaciones implementadas solo en UI (sin validación en API) | Media | Alto | TC-28 a TC-34 atacan directamente la API; fallarán si la validación no está en backend |

---

## 6. Trazabilidad

| Criterio de aceptación PRD | TC cubiertos |
|---|---|
| Admin puede crear, editar, archivar y restaurar cualquier ticket | TC-12, TC-15, TC-17, TC-18 |
| Usuario solo puede editar/archivar sus propios tickets | TC-11, TC-15 |
| Tablero Kanban muestra 4 columnas y permite drag & drop | TC-19, TC-20, TC-21, TC-23 |
| Conflicto de concurrencia muestra mensaje claro | TC-13, TC-14, TC-24 |
| Filtros combinados devuelven resultados correctos | *(fuera de este ciclo — sprint 2)* |
| El sistema soporta 10 usuarios concurrentes | TC-13 + prueba k6 separada |
