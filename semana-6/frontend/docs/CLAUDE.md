# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Reglas globales para el proyecto. Todo agente que trabaje en este repositorio debe leer este archivo antes de generar código.

---

## 0. Estructura del Repositorio y Comandos

### Directorios raíz

```
proyecto_ia/
├── Proyecto/        # Frontend React (Vite + Tailwind + TypeScript)
├── backend/         # Backend Node/Express (stub — solo dependencias, sin server.js aún)
├── stitch/          # Design system: DESIGN.md (fuente de verdad) + screen.png (prototipo)
├── specs.md         # PRD completo
├── backlog.md       # Historias de usuario y edge cases (Gherkin)
└── frontend-specs.md
```

### Comandos (todos corren desde `Proyecto/`)

```bash
npm run dev        # Servidor de desarrollo Vite en localhost:5173
npm run build      # tsc -b && vite build  (type-check + bundle)
npm run lint       # ESLint sobre todo el proyecto
npx vitest         # Correr tests (no hay script "test" en package.json)
npx vitest run     # Tests en modo CI (sin watch)
npx vitest run src/path/to/file.test.ts  # Un solo archivo de test
```

> El backend no tiene `server.js` aún — `backend/` solo contiene `package.json` y `node_modules`.

### Env

Copiar `Proyecto/.env.example` → `Proyecto/.env` y ajustar `VITE_API_BASE_URL` (default: `http://localhost:3000`).

---

## 0b. Notas de Arquitectura de Implementación

### Estado global (Zustand)

Hay dos stores en `src/stores/`:

- **`authStore`** — Se auto-hidrata desde `localStorage` al crearse (la inicialización ocurre dentro del `create()`). Maneja la clase `dark` en `document.documentElement`. El `login()` y `logout()` sincronizan `localStorage` + DOM + estado Zustand en una sola llamada.
- **`uiStore`** — Centraliza: ticket activo (modal abierto), modal de creación, filtros del board, y toasts. Los toasts se auto-eliminan a los 5 segundos via `setTimeout` interno en `addToast`.

Los tickets **no tienen estado global** — `useTickets` (hook) mantiene su propio estado local. Cada vez que un componente usa `useTickets`, hace su propio fetch.

### Capa HTTP (`src/services/api.ts`)

- El interceptor de `401` usa `window.location.href = '/login'` (hard redirect), no React Router. Esto es intencional para limpiar todo el estado.
- El token se adjunta automáticamente desde `localStorage` en cada request via interceptor de request.
- `baseURL` viene de `import.meta.env.VITE_API_BASE_URL`.

### Routing y protección de rutas (`src/App.tsx`)

`ProtectedRoute` vive directamente en `App.tsx` (no en archivo separado). Maneja dos casos: sin token → `/login`; con token pero rol `user` en ruta `adminOnly` → `/board`.

### Permisos (`src/utils/permissions.ts`)

Seis funciones exportadas que implementan la matriz de permisos. `canChangeEstado` permite editar si el usuario es `creado_por` **o** `asignado_a` (resolviendo el caso abierto del PRD §4 a favor del asignado).

### Versiones reales instaladas

Algunas versiones instaladas difieren de las del PRD (no son problema, pero son las reales):
- React Router DOM: **7.x** (no 6.x) — la API de rutas es la misma
- Zustand: **5.x** (no 4.x)
- Recharts: **3.x** (no 2.x)
- `@dnd-kit/sortable`: **10.x** (no 8.x)

---

## 1. Contexto del Proyecto

Mini Jira es una herramienta interna de gestión de tareas para un equipo de 10 personas. Tablero Kanban con estados `Por Hacer → En Progreso → Review → Listo`, autenticación con roles `admin` / `user`, notificaciones por email y dashboard de métricas.

**Referencias canónicas:**
- PRD completo: `specs.md`
- Historias de usuario y edge cases: `backlog.md`
- Design system (fuente de verdad de colores y tipografía): `stitch/DESIGN.md`
- Especificaciones de frontend: `frontend-specs.md`

---

## 2. Stack Tecnológico

| Capa | Tecnología | Versión |
|---|---|---|
| UI | React | **19.x** |
| Tipado | TypeScript | 5.x |
| Build | Vite | 5.x |
| Routing | React Router DOM | 6.x |
| Estado global | Zustand | 4.x |
| Estilos | Tailwind CSS | **3.x** |
| Gráficas | Recharts | ≥2.15 |
| Drag & Drop | @dnd-kit/core + @dnd-kit/sortable + @dnd-kit/utilities | 6.x / 8.x / 3.x |
| HTTP | Axios | 1.x |
| Tipografía | Inter (Google Fonts CDN) | — |
| Iconos | Material Symbols Outlined (Google Fonts CDN) | — |
| Backend | Node.js + Express | 20.x LTS / 4.x |
| ORM | Prisma | 5.x |
| Base de datos | PostgreSQL | 16.x |
| Auth | JWT (TTL: 8h) | — |
| Email | Nodemailer | 6.x |
| Tests | Vitest + Testing Library | — |
| Runtime dev | Node.js | 20.x LTS |

---

## 3. Regla Crítica: Colores

**NUNCA inventes colores. NUNCA uses valores hexadecimales o clases Tailwind de color que no estén en esta lista.**

Todos los colores del proyecto provienen exclusivamente de `stitch/DESIGN.md`. El `tailwind.config.js` debe exponer estos tokens con exactamente estos nombres y valores:

### Tokens de Color (fuente: `stitch/DESIGN.md`)

```
surface:                    #f9f9fb
surface-dim:                #d9dadc
surface-bright:             #f9f9fb
surface-container-lowest:   #ffffff
surface-container-low:      #f3f3f5
surface-container:          #eeeef0
surface-container-high:     #e8e8ea
surface-container-highest:  #e2e2e4
on-surface:                 #1a1c1d
on-surface-variant:         #414755
inverse-surface:            #2f3132
inverse-on-surface:         #f0f0f2
outline:                    #717786
outline-variant:            #c1c6d7
surface-tint:               #005bc1
primary:                    #0058bc
on-primary:                 #ffffff
primary-container:          #0070eb
on-primary-container:       #fefcff
inverse-primary:            #adc6ff
secondary:                  #5d5e63
on-secondary:               #ffffff
secondary-container:        #e0dfe4
on-secondary-container:     #626267
tertiary:                   #9e3d00
on-tertiary:                #ffffff
tertiary-container:         #c64f00
on-tertiary-container:      #fffbff
error:                      #ba1a1a
on-error:                   #ffffff
error-container:            #ffdad6
on-error-container:         #93000a
primary-fixed:              #d8e2ff
primary-fixed-dim:          #adc6ff
on-primary-fixed:           #001a41
on-primary-fixed-variant:   #004493
secondary-fixed:            #e3e2e7
secondary-fixed-dim:        #c6c6cb
on-secondary-fixed:         #1a1b1f
on-secondary-fixed-variant: #46464b
tertiary-fixed:             #ffdbcc
tertiary-fixed-dim:         #ffb595
on-tertiary-fixed:          #351000
on-tertiary-fixed-variant:  #7c2e00
background:                 #f9f9fb
on-background:              #1a1c1d
surface-variant:            #e2e2e4
status-todo:                #8E8E93
status-progress:            #007AFF
status-review:              #FFB340
status-done:                #34C759
priority-high:              #FF3B30
priority-medium:            #FF9500
priority-low:               #5856D6
background-primary:         #FFFFFF
surface-elevated:           #FFFFFF
```

### Usos semánticos de los colores

| Token | Uso |
|---|---|
| `primary` | Acciones principales, links activos, botón Primary |
| `status-todo` | Badge / borde "Por Hacer" |
| `status-progress` | Badge / borde "En Progreso" |
| `status-review` | Badge / borde "Review" |
| `status-done` | Badge / borde "Listo" |
| `priority-high` | Dot/chip prioridad Alta |
| `priority-medium` | Dot/chip prioridad Media |
| `priority-low` | Dot/chip prioridad Baja |
| `error` | Mensajes de error, toast error |
| `surface-container-lowest` | Fondo de tarjetas y modales |
| `outline-variant` | Bordes de inputs en reposo |
| `on-surface` | Texto principal |
| `on-surface-variant` | Texto secundario / metadatos |

---

## 4. Diseño y Estilos

### Tipografía (clases Tailwind custom)

| Clase | Tamaño | Peso | Uso |
|---|---|---|---|
| `text-headline-lg` | 32px / lh40 | 700 | Títulos de página (desktop) |
| `text-headline-lg-mobile` | 24px / lh32 | 700 | Títulos de página (mobile) |
| `text-headline-md` | 20px / lh28 | 600 | Encabezados de sección, nombre de columna |
| `text-body-lg` | 17px / lh24 | 400 | Contenido primario |
| `text-body-md` | 15px / lh22 | 400 | Descripción de tickets |
| `text-label-md` | 13px / lh18 | 500 | Metadatos, nav labels |
| `text-label-sm` | 11px / lh16 | 600 (uppercase) | Status chips, priority chips |

### Border Radius

| Uso | Clase Tailwind | Valor |
|---|---|---|
| Botones, inputs, tarjetas | `rounded` (DEFAULT) | 12px |
| — | `rounded-lg` | 14px |
| Modales, contenedores dashboard | `rounded-xl` | 16px |
| Chips de estado/prioridad, avatares | `rounded-full` | 9999px |

### Sombras

| Nombre | Valor | Uso |
|---|---|---|
| `shadow-sm` | `0px 1px 3px rgba(0,0,0,0.05), 0px 1px 2px rgba(0,0,0,0.1)` | Tarjetas en reposo |
| `shadow-md` | `0px 4px 6px -1px rgba(0,0,0,0.08), 0px 2px 4px -1px rgba(0,0,0,0.04)` | Hover, dropdowns activos |
| `shadow-lg` | Tailwind default | Tarjeta al arrastrar |

### Modo Oscuro

- `darkMode: 'class'` en `tailwind.config.js`.
- La clase `dark` se añade/quita en `document.documentElement`.
- Todos los componentes usan variantes `dark:` de Tailwind.

### Espaciado

- Sistema base de 4px. Todos los paddings/margins deben ser múltiplos de 4.
- Max-width del contenedor: 1200px.

---

## 5. Arquitectura Frontend

### Estructura de carpetas (canónica)

```
src/
├── assets/
├── components/
│   ├── ui/          # Átomos: Button, Input, Select, Modal, Badge, Avatar, Tag, Toast, Spinner, EmptyState
│   ├── layout/      # AppLayout, AuthLayout, SideNav, TopNav
│   ├── ticket/      # TicketCard, TicketModal, TicketForm, CommentList, CommentItem, CommentForm
│   ├── board/       # KanbanBoard, KanbanColumn, FilterBar
│   └── dashboard/   # MetricCard, BarChartCard, DonutChartCard
├── pages/           # LoginPage, BoardPage, DashboardPage, AdminPage, SettingsPage, NotFoundPage
├── stores/          # authStore.ts, uiStore.ts (Zustand)
├── hooks/           # useTickets, useTicket, useUsers, useMetrics
├── services/        # api.ts (Axios instance), auth.ts, tickets.ts, comments.ts, users.ts, metrics.ts
├── types/           # index.ts — todos los tipos TypeScript
└── utils/           # permissions.ts, dateFormat.ts, initials.ts
```

### Reglas de React 19

- **No usar `forwardRef`**. En React 19 `ref` es una prop ordinaria; los componentes la reciben directamente.
- `useActionState` y `useOptimistic` están disponibles y pueden usarse para formularios y actualizaciones optimistas.

---

## 6. Reglas de Negocio

### Permisos (centralizar en `utils/permissions.ts`)

| Acción | `user` propio | `user` ajeno | `admin` |
|---|:---:|:---:|:---:|
| Ver tickets activos | ✅ | ✅ | ✅ |
| Ver tickets archivados | ✅ | ❌ | ✅ |
| Crear ticket | ✅ | — | ✅ |
| Editar título/descripción | ✅ | ❌ | ✅ |
| Cambiar estado | ✅ | ❌ | ✅ |
| Asignar/reasignar | ❌ | ❌ | ✅ |
| Archivar | ✅ | ❌ | ✅ |
| Desarchivar | ❌ | ❌ | ✅ |
| Comentar | ✅ | ✅ | ✅ |
| Editar/borrar comentario propio | ✅ | — | ✅ |
| Ver dashboard | ✅ | — | ✅ |
| Gestionar usuarios | ❌ | — | ✅ |

El frontend aplica estas restricciones para UX (`disabled` / `hidden`). El backend es la fuente de verdad de seguridad.

### Concurrencia Optimista (HTTP 409)

1. `TicketModal` almacena `ticket.version` en estado local del formulario al abrir.
2. Todo `PATCH /tickets/:id` incluye `version` en el payload.
3. Si la respuesta es `409`: mostrar `Toast` de tipo `error` con el mensaje exacto:
   > "Alguien más editó este ticket mientras trabajabas. Recarga para ver los cambios y vuelve a guardar."
4. Los valores editados por el usuario **no se descartan** del formulario.

### Archivado (Soft-Delete)

- El botón en UI se etiqueta **"Eliminar"**.
- La acción real es `PATCH /tickets/:id` con `{ archivado: true, version }`.
- Los tickets archivados **nunca** aparecen en el board (ni con filtros activos).
- Solo `admin` puede ver y restaurar tickets archivados.

### Validaciones de Formulario

| Campo | Regla |
|---|---|
| `titulo` | Requerido; máx. 200 chars con contador visible "X / 200" |
| `etiquetas` | Máx. 5; input deshabilitado al llegar al límite |
| `comentario.cuerpo` | Requerido; máx. 2000 chars con contador; botón "Publicar" deshabilitado si vacío |

### Sesión y JWT

- El interceptor de Axios captura `401` → ejecuta `authStore.logout()` → redirige a `/login` → muestra toast:
  > "Tu sesión expiró. Inicia sesión nuevamente."
- Token almacenado en `localStorage`.

---

## 7. Tests

Cubrir obligatoriamente:

| Módulo | Qué probar |
|---|---|
| `utils/permissions.ts` | Toda la matriz de permisos |
| `utils/dateFormat.ts` | Formatos de fecha correctos |
| `TicketForm` | Título vacío, título > 200 chars, 6ª etiqueta bloqueada |
| `CommentForm` | Publicar comentario vacío bloqueado |
| `authStore` | login guarda token; logout limpia estado |
| `ProtectedRoute` | Sin token → `/login`; `user` en `/admin` → `/board` |
| `TicketModal` — 409 | Toast correcto; formulario no se resetea |

**No testear** en v1: componentes visuales sin lógica, integración real con la API (e2e fuera de scope).

---

## 8. Rutas

| Ruta | Protección | Notas |
|---|---|---|
| `/login` | Pública | Redirige a `/board` si ya autenticado |
| `/` | Protegida | Redirige a `/board` |
| `/board` | Protegida (todos) | Tablero Kanban |
| `/board?ticket=<uuid>` | Protegida (todos) | Abre `TicketModal` automáticamente (deep-link desde email) |
| `/dashboard` | Protegida (todos) | Métricas del equipo |
| `/admin` | Protegida (solo `admin`) | Gestión de usuarios |
| `/settings` | Protegida (todos) | Preferencias (tema) |
| `*` | — | `NotFoundPage` |

---

## 9. Variables de Entorno

```
VITE_API_BASE_URL=http://localhost:3000
```

La instancia Axios lee `import.meta.env.VITE_API_BASE_URL` como `baseURL`.

---

## 10. Out-of-Scope (v1)

No implementar en esta versión:

- Múltiples proyectos o boards
- Adjuntos/archivos en tickets
- WebSockets / notificaciones en tiempo real
- @menciones en comentarios
- Métricas por usuario individual
- Reportes PDF/Excel
- SSO / Google Workspace
- API pública
- Eliminación permanente de datos
