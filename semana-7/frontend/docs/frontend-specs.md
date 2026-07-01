# Frontend Specs — Mini Jira v1

**Fecha:** 2026-06-21  
**Estado:** Pendiente de confirmación  
**Referencia:** PRD (specs.md), Backlog (backlog.md), Design System (stitch/DESIGN.md), C4 (c4_model.md)

---

## 1. Stack y Versiones

| Tecnología | Versión | Rol |
|---|---|---|
| **React** | 19.x | UI library |
| **TypeScript** | 5.x | Tipado estático (no especificado en PRD, decisión de calidad: modelo de datos complejo requiere tipos) |
| **Vite** | 5.x | Build tool (Create React App está deprecated) |
| **React Router DOM** | 6.x | Routing SPA |
| **Zustand** | 4.x | Estado global (sesión, tema, UI) |
| **Tailwind CSS** | 3.x | Estilos (tokens del design system ya mapeados en prototipo Stitch) |
| **Recharts** | 2.15+ | Gráficas del dashboard (barras + dona). Requiere ≥2.15 para soporte oficial de React 19 como peer dependency |
| **@dnd-kit/core** | 6.x | Motor de drag & drop |
| **@dnd-kit/sortable** | 8.x | Abstracciones sortable para columnas Kanban |
| **@dnd-kit/utilities** | 3.x | CSS helpers de transformación para DnD |
| **Axios** | 1.x | Cliente HTTP con interceptores JWT |
| **Inter** | — | Tipografía (Google Fonts CDN) |
| **Material Symbols Outlined** | — | Iconografía (Google Fonts CDN, tal como en prototipo) |

**Entorno de desarrollo:** Node.js 20.x LTS

---

## 2. Dependencias

### 2.1 Producción

```
react
react-dom
react-router-dom
zustand
recharts
@dnd-kit/core
@dnd-kit/sortable
@dnd-kit/utilities
axios
```

### 2.2 Desarrollo

```
vite
@vitejs/plugin-react
typescript
@types/react          # 19.x
@types/react-dom      # 19.x
tailwindcss
postcss
autoprefixer
vitest
@vitest/ui
@testing-library/react
@testing-library/user-event
@testing-library/jest-dom
jsdom
```

---

## 3. Modelo de Datos (Tipos TypeScript)

Mapeado directamente desde el ERD y modelo del PRD §3.

```typescript
type Rol = 'admin' | 'user'
type Tema = 'light' | 'dark'
type EstadoTicket = 'por_hacer' | 'en_progreso' | 'review' | 'listo'
type PrioridadTicket = 'alta' | 'media' | 'baja'

interface Usuario {
  id: string            // UUID
  nombre: string
  email: string
  rol: Rol
  tema: Tema
  activo: boolean
  creado_en: string     // ISO timestamp
}

interface Ticket {
  id: string            // UUID
  titulo: string        // max 200 chars, requerido
  descripcion: string | null
  estado: EstadoTicket
  prioridad: PrioridadTicket
  asignado_a: string | null   // UUID → Usuario
  creado_por: string          // UUID → Usuario
  fecha_vcto: string | null   // ISO date (YYYY-MM-DD)
  etiquetas: string[]         // max 5 elementos
  archivado: boolean
  archivado_en: string | null
  creado_en: string
  actualizado_en: string
  version: number             // control de concurrencia optimista
  // Relaciones expandidas (cuando la API las incluye)
  asignado_a_usuario?: Pick<Usuario, 'id' | 'nombre' | 'email'>
  creado_por_usuario?: Pick<Usuario, 'id' | 'nombre' | 'email'>
}

interface Comentario {
  id: string
  ticket_id: string
  autor_id: string
  cuerpo: string        // max 2000 chars, requerido
  creado_en: string
  autor?: Pick<Usuario, 'id' | 'nombre'>
}

// Payloads de escritura (omiten campos generados por el servidor)
interface CrearTicketPayload {
  titulo: string
  descripcion?: string
  prioridad?: PrioridadTicket
  fecha_vcto?: string
  etiquetas?: string[]
}

interface ActualizarTicketPayload {
  titulo?: string
  descripcion?: string
  estado?: EstadoTicket
  prioridad?: PrioridadTicket
  asignado_a?: string | null
  fecha_vcto?: string | null
  etiquetas?: string[]
  version: number       // OBLIGATORIO en toda actualización
}

interface CrearComentarioPayload {
  cuerpo: string
}
```

---

## 4. Rutas y Navegación

| Ruta | Componente página | Protección | Descripción |
|---|---|---|---|
| `/login` | `LoginPage` | Pública (redirige a `/board` si ya autenticado) | Formulario email + contraseña |
| `/` | — | Protegida | Redirige automáticamente a `/board` |
| `/board` | `BoardPage` | Protegida (todos los roles) | Tablero Kanban principal |
| `/board?ticket=<uuid>` | `BoardPage` + `TicketModal` | Protegida | Deep-link desde emails de notificación; el board detecta el parámetro y abre el modal al cargar |
| `/dashboard` | `DashboardPage` | Protegida (todos los roles) | Métricas del equipo |
| `/admin` | `AdminPage` | Protegida (solo `admin`) | Gestión de usuarios |
| `/settings` | `SettingsPage` | Protegida (todos los roles) | Preferencias del usuario (tema oscuro/claro) |
| `*` | `NotFoundPage` | — | Ruta no encontrada |

**Estrategia de protección:** Componente `ProtectedRoute` que verifica token en Zustand. Si no hay token, redirige a `/login`. Si la ruta requiere `admin` y el rol es `user`, redirige a `/board`.

---

## 5. Arquitectura de Componentes

### 5.1 Árbol general

```
App
├── AuthLayout          (solo /login)
│   └── LoginPage
│       └── LoginForm
│
└── AppLayout           (rutas protegidas)
    ├── SideNav
    │   ├── AppLogo
    │   ├── NavLink × N   (Board, Dashboard, Settings)
    │   └── UserCard      (avatar, nombre, rol, botón "Crear Ticket")
    ├── TopNav
    │   ├── SearchInput   (filtro visual en-cliente sobre tarjetas visibles)
    │   ├── NotificationBell  (icono con badge rojo — placeholder visual v1, sin inbox)
    │   └── UserMenu      (avatar, nombre, logout)
    └── <Outlet>          (contenido de la ruta activa)
        ├── BoardPage
        ├── DashboardPage
        ├── AdminPage
        └── SettingsPage
```

### 5.2 BoardPage

```
BoardPage
├── FilterBar
│   ├── FilterSelect    estado (por_hacer | en_progreso | review | listo | todos)
│   ├── FilterSelect    prioridad (alta | media | baja | todas)
│   ├── FilterSelect    asignado_a (lista de usuarios | cualquiera)
│   ├── TagFilterInput  etiqueta (texto libre)
│   └── DateRangeInput  rango de fecha_vcto
├── KanbanBoard         (DnD context de @dnd-kit)
│   ├── KanbanColumn    "Por Hacer"  (droppable)
│   │   ├── ColumnHeader  (título, contador, botón "+")
│   │   └── TicketCard × N  (draggable)
│   ├── KanbanColumn    "En Progreso"
│   ├── KanbanColumn    "Review"
│   └── KanbanColumn    "Listo"
└── TicketModal         (portal, se monta cuando hay ticket seleccionado)
    ├── TicketModalHeader  (título editable, botón cerrar, botón "Eliminar"/Archivar)
    ├── TicketForm
    │   ├── DescripcionField
    │   ├── EstadoSelect
    │   ├── PrioridadSelect
    │   ├── AsignadoSelect     (solo visible/editable para admin)
    │   ├── FechaVctoInput
    │   └── EtiquetasInput     (chips, máx 5)
    └── CommentsSection
        ├── CommentList
        │   └── CommentItem × N  (texto, autor, fecha, botón editar/borrar propio)
        └── CommentForm        (textarea + botón "Publicar")
```

**TicketModal en modo Crear:** mismos campos excepto CommentsSection. Se abre desde el botón "Crear Ticket" en SideNav y desde los botones "+" en ColumnHeader.

### 5.3 DashboardPage

```
DashboardPage
├── DashboardHeader   (título "Métricas del equipo", subtítulo período)
├── MetricsRow
│   ├── MetricCard    "Tickets cerrados este mes" (contador numérico)
│   ├── MetricCard    "Total activos"
│   └── MetricCard    "En progreso ahora"
├── BarChartCard
│   └── BarChart      (Recharts) — tickets cerrados por mes, últimos 6 meses
└── DonutChartCard
    └── PieChart      (Recharts) — distribución actual por estado
```

### 5.4 AdminPage

```
AdminPage
├── AdminHeader    (título, botón "Nuevo usuario")
├── UsersTable
│   └── UserRow × N
│       ├── Avatar + nombre + email + rol + estado (activo/inactivo)
│       ├── RolBadge
│       └── AccionesMenu  (Desactivar/Activar)
└── CreateUserModal
    ├── NombreInput
    ├── EmailInput
    ├── RolSelect     (admin | user)
    └── PasswordInput (temporal, el usuario debería cambiarla)
```

### 5.5 SettingsPage

```
SettingsPage
├── SectionHeader    "Apariencia"
└── ThemeToggle      (switch Claro / Oscuro, persiste en usuario.tema vía PATCH /me)
```

### 5.6 Componentes UI Base (shared)

| Componente | Variantes | Notas |
|---|---|---|
| `Button` | primary, secondary, ghost | Tamaños sm, md, lg |
| `Input` | default, error | Label, helper text, char counter |
| `Select` | — | Custom dropdown, accesible |
| `Modal` | — | Portal + overlay + focus trap |
| `Badge` (Status) | por_hacer, en_progreso, review, listo | Pills con color semitransparente |
| `Badge` (Prioridad) | alta, media, baja | Dot coloreado + label en mayúsculas |
| `Avatar` | — | Iniciales con color de fondo determinístico, o imagen |
| `Tag` | — | Chip de etiqueta con botón "×" para eliminar |
| `Toast` | info, success, error, warning | Notificaciones transitorias en esquina superior derecha |
| `Spinner` | — | Loading state inline y de pantalla completa |
| `EmptyState` | — | Ilustración + texto para listas vacías |

> **Nota React 19:** En React 19 `ref` es una prop ordinaria; **no se usa `forwardRef`** en ningún componente. Los componentes que expongan un `ref` lo reciben directamente en sus props. Los hooks `useActionState` y `useOptimistic` están disponibles para simplificar formularios y actualizaciones optimistas del board, pero su uso queda a criterio de implementación.

---

## 6. Estructura de Carpetas

```
src/
├── assets/
│   └── logo.svg
│
├── components/
│   ├── ui/               # Átomos reutilizables sin lógica de negocio
│   │   ├── Button/
│   │   ├── Input/
│   │   ├── Select/
│   │   ├── Modal/
│   │   ├── Badge/
│   │   ├── Avatar/
│   │   ├── Tag/
│   │   ├── Toast/
│   │   ├── Spinner/
│   │   └── EmptyState/
│   │
│   ├── layout/           # Estructura de navegación
│   │   ├── AppLayout/
│   │   ├── AuthLayout/
│   │   ├── SideNav/
│   │   └── TopNav/
│   │
│   ├── ticket/           # Componentes del dominio ticket
│   │   ├── TicketCard/
│   │   ├── TicketModal/
│   │   ├── TicketForm/
│   │   ├── CommentList/
│   │   ├── CommentItem/
│   │   └── CommentForm/
│   │
│   ├── board/            # Componentes del tablero Kanban
│   │   ├── KanbanBoard/
│   │   ├── KanbanColumn/
│   │   └── FilterBar/
│   │
│   └── dashboard/        # Componentes de métricas
│       ├── MetricCard/
│       ├── BarChartCard/
│       └── DonutChartCard/
│
├── pages/
│   ├── LoginPage/
│   ├── BoardPage/
│   ├── DashboardPage/
│   ├── AdminPage/
│   ├── SettingsPage/
│   └── NotFoundPage/
│
├── stores/               # Zustand stores
│   ├── authStore.ts      # user, token, tema; acciones login/logout/updateTema
│   └── uiStore.ts        # activeTicketId, isCreateModalOpen, toast queue, filtros activos
│
├── hooks/                # Custom hooks que abstraen llamadas a servicios
│   ├── useTickets.ts
│   ├── useTicket.ts      # Detalle + comentarios de un ticket
│   ├── useUsers.ts
│   └── useMetrics.ts
│
├── services/             # Capa de acceso a la API REST
│   ├── api.ts            # Instancia axios; interceptor añade Authorization: Bearer <token>; maneja 401
│   ├── auth.ts           # POST /login, POST /logout
│   ├── tickets.ts        # CRUD de tickets
│   ├── comments.ts       # CRUD de comentarios
│   ├── users.ts          # CRUD de usuarios (admin)
│   └── metrics.ts        # GET /metrics/monthly, GET /metrics/by-status
│
├── types/
│   └── index.ts          # Todos los tipos TypeScript del §3
│
├── utils/
│   ├── permissions.ts    # canEdit(ticket, user), canAssign(user), canUnarchive(user), etc.
│   ├── dateFormat.ts     # Formateadores de fecha (sin librerías externas)
│   └── initials.ts       # "Marcos López" → "ML" para avatares
│
├── App.tsx               # Definición de rutas con React Router
├── main.tsx              # Entry point, monta App
└── vite-env.d.ts
```

**Archivos de configuración en raíz:**
```
tailwind.config.js    # Tokens del design system (colores, radios, tipografía)
postcss.config.js
vite.config.ts        # include jsdom para Vitest
tsconfig.json
.env.example          # VITE_API_BASE_URL=http://localhost:3000
```

---

## 7. Gestión de Estado (Zustand)

### 7.1 `authStore`

| Campo/Acción | Tipo | Descripción |
|---|---|---|
| `user` | `Usuario \| null` | Usuario autenticado actualmente |
| `token` | `string \| null` | JWT; persiste en `localStorage` |
| `login(token, user)` | función | Guarda token y usuario; aplica tema |
| `logout()` | función | Limpia store y `localStorage`; navega a `/login` |
| `updateTema(tema)` | función | Cambia tema en store y en `<html>` classList |

### 7.2 `uiStore`

| Campo/Acción | Tipo | Descripción |
|---|---|---|
| `activeTicketId` | `string \| null` | UUID del ticket cuyo modal está abierto |
| `isCreateModalOpen` | `boolean` | Modal de creación de ticket |
| `filters` | `FilterState` | Estado actual de los filtros del board |
| `toasts` | `Toast[]` | Cola de notificaciones transitorias |
| `openTicket(id)` | función | Establece `activeTicketId` y actualiza URL (`?ticket=id`) |
| `closeTicket()` | función | Limpia `activeTicketId` y quita query param |
| `addToast(toast)` | función | Añade toast con auto-dismiss (5s) |

### 7.3 Tema oscuro

El tema se aplica añadiendo o quitando la clase `dark` en `document.documentElement`. Tailwind usa `darkMode: 'class'`. La clase se aplica en tres momentos:
1. Al inicializar la app (lectura del token/usuario en `localStorage`)
2. Al hacer login exitoso (valor de `usuario.tema`)
3. Al cambiar el toggle en SettingsPage (además de PATCH `/me` para persistir)

---

## 8. Reglas de Negocio (Frontend)

### 8.1 Permisos — lo que aplica en UI

| Condición | Restricción |
|---|---|
| `user` viendo ticket ajeno | Campos título, descripción, prioridad, etiquetas: `readonly` |
| `user` viendo ticket ajeno | Botón "Eliminar" oculto |
| `user` viendo ticket ajeno | Campo `asignado_a`: oculto |
| `user` es asignado O creador | Puede cambiar `estado` (dropdown habilitado) |
| Solo `admin` | Campo `asignado_a` editable; visible como solo lectura para `user` |
| Solo `admin` | Puede ver tickets archivados de otros en panel Admin |
| Solo `admin` | Botón "Desarchivar" visible |
| Solo `admin` | Acceso a `/admin` |

> La lógica de permisos se centraliza en `utils/permissions.ts` y los componentes la consumen para decidir disabled/hidden. El backend es la fuente de verdad; el frontend aplica restricciones para UX, no como medida de seguridad.

### 8.2 Concurrencia optimista (HTTP 409)

1. Al abrir `TicketModal` en modo edición, el frontend almacena `ticket.version` en el estado local del formulario.
2. Todo `PATCH /tickets/:id` incluye `{ ...cambios, version: versionLocal }`.
3. Si la respuesta es `409 Conflict`, se muestra un `Toast` de tipo `error` con el mensaje: _"Alguien más editó este ticket mientras trabajabas. Recarga para ver los cambios y vuelve a guardar."_
4. Los valores editados por el usuario **permanecen en el formulario** (no se descartan).
5. El usuario debe cerrar el modal, reabrirlo (recargando datos frescos) y aplicar sus cambios nuevamente.

### 8.3 Validaciones en formularios

| Campo | Regla | Feedback visual |
|---|---|---|
| `titulo` | Requerido | Mensaje de error debajo del campo |
| `titulo` | Máx. 200 chars | Contador de caracteres visible: "143 / 200" |
| `etiquetas` | Máx. 5 | Input de nueva etiqueta deshabilitado al llegar a 5; mensaje: "Límite de 5 etiquetas alcanzado" |
| `comentario.cuerpo` | Requerido | Botón "Publicar" deshabilitado si vacío |
| `comentario.cuerpo` | Máx. 2000 chars | Contador de caracteres en textarea |

La validación ocurre **antes** de enviar la petición. Si el backend retorna error de validación (422), se muestra como toast de error.

### 8.4 Drag & Drop

- Se usa `@dnd-kit/core` con `DndContext` envolviendo todo `KanbanBoard`.
- Cada `TicketCard` es un elemento `Draggable`.
- Cada `KanbanColumn` es un `Droppable`.
- Al soltar una tarjeta en una columna diferente, se dispara inmediatamente un `PATCH /tickets/:id` con el nuevo estado y el `version` actual.
- Si la respuesta es exitosa: la columna del board se actualiza.
- Si la respuesta es `409`: se revierte la posición visual de la tarjeta y se muestra el toast de concurrencia.
- Si la respuesta es `403` (sin permisos): se revierte y se muestra toast de error de permisos.
- Comportamiento visual al arrastrar: la tarjeta se eleva (`shadow-lg`, `scale(1.02)`) siguiendo el estilo del design system.

### 8.5 Deep-link desde notificaciones de email

- Los emails incluyen un enlace a `/board?ticket=<uuid>`.
- Al cargar `BoardPage`, se lee el query param `ticket`. Si existe, se llama a la API para obtener ese ticket específico y se abre `TicketModal` automáticamente.
- Si el ticket no existe, está archivado (y el usuario no es admin), o el usuario no tiene permisos de lectura, se muestra un toast informativo y se elimina el query param.

### 8.6 Filtros del Board

- Los filtros son estado local en `uiStore.filters`.
- El filtrado se aplica en cliente sobre la lista de tickets cargados (no requiere llamadas adicionales a la API).
- Excepción: el campo `asignado_a` es un select poblado dinámicamente con la lista de usuarios.
- Los tickets archivados (`archivado: true`) **nunca** aparecen en el board, independientemente de los filtros activos.
- El filtro de fecha se aplica sobre `fecha_vcto`: muestra tickets con `fecha_vcto` dentro del rango seleccionado o tickets sin fecha si no se activa el filtro.

### 8.7 Autenticación y expiración de sesión

- El token JWT tiene TTL de 8 horas.
- El interceptor de Axios captura respuestas `401`. Al recibirlo, ejecuta `authStore.logout()` y redirige a `/login` mostrando un toast: _"Tu sesión expiró. Inicia sesión nuevamente."_
- El token se almacena en `localStorage` (no en cookies) ya que es una herramienta interna sin riesgo de XSS de terceros no controlados.

### 8.8 Ticket "Eliminado" = Archivado (soft-delete)

- El botón en UI se etiqueta **"Eliminar"**.
- La acción real es `PATCH /tickets/:id` con `{ archivado: true, version }`.
- Tras el archivado exitoso, el ticket desaparece del board inmediatamente (filtrado local).
- Solo un `admin` ve el botón **"Restaurar"** en la vista de detalle de tickets archivados.

### 8.9 Búsqueda

- La barra de búsqueda en `TopNav` filtra en cliente sobre los tickets visibles en el board.
- Busca coincidencias en `titulo` y `descripcion`.
- No dispara llamadas a la API.
- El placeholder es _"Buscar tickets..."_.

---

## 9. Design Tokens (Tailwind)

Configuración ya definida en el prototipo Stitch y consolidada aquí como referencia canónica.

### Colores principales

| Token | Valor | Uso |
|---|---|---|
| `primary` | `#0058bc` | Acciones principales, links activos |
| `status-todo` | `#8E8E93` | Badge estado "Por Hacer" |
| `status-progress` | `#007AFF` | Badge estado "En Progreso", borde izquierdo |
| `status-review` | `#FFB340` | Badge estado "Review", borde izquierdo |
| `status-done` | `#34C759` | Badge estado "Listo" |
| `priority-high` | `#FF3B30` | Dot/chip prioridad Alta |
| `priority-medium` | `#FF9500` | Dot/chip prioridad Media |
| `priority-low` | `#5856D6` | Dot/chip prioridad Baja |
| `error` | `#ba1a1a` | Mensajes de error, toast error |

### Tipografía

| Clase | Tamaño | Peso | Uso |
|---|---|---|---|
| `text-headline-lg` | 32px / lh40 | 700 | Títulos de página (desktop) |
| `text-headline-md` | 20px / lh28 | 600 | Encabezados de sección, nombre de columna |
| `text-body-lg` | 17px / lh24 | 400 | Contenido primario |
| `text-body-md` | 15px / lh22 | 400 | Descripción de tickets |
| `text-label-md` | 13px / lh18 | 500 | Metadatos, nav labels |
| `text-label-sm` | 11px / lh16 | 600 | Status chips, priority chips (uppercase) |

### Border radius

| Token | Valor | Uso |
|---|---|---|
| `rounded` (DEFAULT) | 12px | Botones, inputs, tarjetas |
| `rounded-lg` | 14px | — |
| `rounded-xl` | 16px | Modales, contenedores grandes del dashboard |
| `rounded-full` | 9999px | Chips de estado/prioridad, avatares |

### Sombras

| Nombre | Valor | Uso |
|---|---|---|
| `shadow-sm` (custom) | `0px 1px 3px rgba(0,0,0,0.05), 0px 1px 2px rgba(0,0,0,0.1)` | Tarjetas en reposo |
| `shadow-md` | `0px 4px 6px -1px rgba(0,0,0,0.08), 0px 2px 4px -1px rgba(0,0,0,0.04)` | Hover, dropdowns activos |
| `shadow-lg` | Tailwind default | Tarjeta al arrastrar |

### Modo oscuro

Tailwind `darkMode: 'class'`. La clase `dark` se añade a `<html>`. Todos los colores de superficie e inversa están definidos en los tokens. Los componentes usan clases `dark:` de Tailwind.

---

## 10. Tests (Vitest + Testing Library)

### Qué se testea

| Categoría | Qué probar |
|---|---|
| `utils/permissions.ts` | Todos los casos de la matriz de permisos |
| `utils/dateFormat.ts` | Formatos de fecha correctos |
| `TicketForm` | Validaciones: título vacío, título > 200 chars, 6ª etiqueta bloqueada |
| `CommentForm` | Publicar comentario vacío bloqueado |
| `authStore` | login guarda token; logout limpia estado |
| `ProtectedRoute` | Redirige a `/login` sin token; redirige a `/board` si `user` accede a `/admin` |
| Manejo 409 en `TicketModal` | Toast correcto, formulario no se resetea |

### Qué NO se testea en v1

- Componentes puramente visuales sin lógica (avatares, badges estáticos).
- La integración real con la API (tests e2e fuera de scope v1).

---

## 11. Variables de Entorno

```
VITE_API_BASE_URL=http://localhost:3000   # URL base de la API REST
```

La instancia de Axios lee `import.meta.env.VITE_API_BASE_URL` como `baseURL`.

---

## 12. Pendientes / Decisiones abiertas del PRD que afectan el frontend

| Ítem | Origen | Impacto en frontend |
|---|---|---|
| ¿Puede un `user` cambiar el estado de un ticket asignado que no creó? | PRD §4 nota | Lógica de `canChangeEstado()` en `permissions.ts`. Asunción actual: **sí puede** si es el asignado. |
| Vista mobile del board (scroll horizontal vs. tabs verticales) | DESIGN.md | Actualmente spec asume **scroll horizontal** (igual que prototipo). Ajustable sin cambio de arquitectura. |
| Número secuencial de ticket (`#MJ-101`) | Prototipo Stitch | El modelo solo tiene UUID. Si se requiere número secuencial, el backend debe añadir campo `numero_ticket` (auto-increment). Frontend mostraría ese campo; actualmente no especificado en PRD. |
