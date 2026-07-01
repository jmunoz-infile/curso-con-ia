# Mini-Jira Frontend Specifications

**Versión:** 1.0  
**Fecha:** 2026-06-10  
**Estado:** Aprobada para implementación

---

## 1. Stack Tecnológico

### Dependencias Principales
- **React**: 18.2.x (con StrictMode)
- **TypeScript**: 5.3.x (strict mode)
- **Material-UI (MUI)**: 5.x (componentes, iconos, sistema de temas)
- **Redux Toolkit**: 1.9.x (gestión de estado global)
- **RTK Query**: 1.9.x (caching y sincronización de datos del servidor)
- **React Router**: 6.x (routing cliente)
- **React Hook Form**: 7.x + Zod (validación de formularios)
- **Socket.io-client**: 4.x (WebSocket tiempo real)
- **Notistack**: 3.x (notificaciones/toasts)
- **react-beautiful-dnd** o **dnd-kit** (drag & drop Kanban)
- **date-fns**: 3.x (manipulación de fechas)
- **axios**: 1.x (HTTP client, fallback a fetch)

### Herramientas de Desarrollo
- **Build Tool**: Vite 5.x
- **Package Manager**: npm (no yarn/pnpm)
- **Testing Framework**: Jest 29.x
- **Testing Library**: React Testing Library 14.x
- **Linting**: ESLint 8.x + Prettier
- **Node**: 18.x LTS o superior

### Versión API
- Backend API: **v1** (ej: `/api/v1/projects`, `/api/v1/tasks`)

---

## 2. Modelo de Datos (Entidades Principales)

### 2.1 Project
```
{
  id: string (UUID)
  name: string (required, max 100 chars)
  description: string (max 500 chars)
  created_by: string (user_id)
  created_at: ISO 8601 datetime
  updated_at: ISO 8601 datetime
  status: 'active' | 'archived'
  team_id: string (referencia a Team)
}
```

### 2.2 Task
```
{
  id: string (UUID)
  title: string (required, max 200 chars)
  description: string (markdown, max 2000 chars)
  project_id: string (required)
  sprint_id: string | null
  status: 'todo' | 'in_progress' | 'in_review' | 'done'
  priority: 'low' | 'medium' | 'high' | 'critical'
  assigned_to: string | null (user_id)
  created_by: string (user_id)
  parent_task_id: string | null (para subtareas)
  due_date: ISO 8601 date | null
  tags: string[] (array de tag_ids)
  created_at: ISO 8601 datetime
  updated_at: ISO 8601 datetime
  order: number (para ordenamiento Kanban)
}
```

### 2.3 User
```
{
  id: string (UUID)
  email: string (unique, required)
  full_name: string (required)
  avatar_url: string | null
  role: 'admin' | 'project_manager' | 'developer' | 'viewer'
  team_id: string (equipo asignado)
  created_at: ISO 8601 datetime
  updated_at: ISO 8601 datetime
  is_active: boolean
}
```

### 2.4 Sprint
```
{
  id: string (UUID)
  name: string (required, max 100 chars)
  project_id: string (required)
  start_date: ISO 8601 date
  end_date: ISO 8601 date
  status: 'planned' | 'active' | 'completed'
  created_at: ISO 8601 datetime
  updated_at: ISO 8601 datetime
}
```

### 2.5 Tag (Etiqueta)
```
{
  id: string (UUID)
  name: string (required, max 50 chars)
  color: string (hex color, ej: '#FF5733')
  project_id: string (required)
  created_at: ISO 8601 datetime
}
```

### 2.6 Comment
```
{
  id: string (UUID)
  task_id: string (required)
  author_id: string (user_id, required)
  content: string (markdown, max 2000 chars)
  created_at: ISO 8601 datetime
  updated_at: ISO 8601 datetime | null
  likes_count: number
  user_liked: boolean (computed by frontend)
}
```

### 2.7 Audit Log (Historial)
```
{
  id: string (UUID)
  entity_type: 'task' | 'project' | 'sprint' | 'comment'
  entity_id: string
  action: 'created' | 'updated' | 'deleted' | 'moved'
  changed_by: string (user_id)
  changes: object {
    field_name: { old_value, new_value }
  }
  timestamp: ISO 8601 datetime
}
```

### 2.8 Team (Equipo)
```
{
  id: string (UUID)
  name: string (required)
  description: string | null
  created_by: string (user_id)
  members: string[] (user_ids)
  created_at: ISO 8601 datetime
  updated_at: ISO 8601 datetime
}
```

---

## 3. Arquitectura de Componentes

### 3.1 Estructura de Árbol de Componentes

```
<App>
  ├── <Layout>
  │   ├── <Sidebar> (navegación, equipo selector)
  │   ├── <Header> (usuario, notificaciones, logout)
  │   └── <MainContent>
  │       └── <Router>
  │           ├── <AuthPages>
  │           │   ├── <LoginPage>
  │           │   └── <SignupPage>
  │           ├── <DashboardPage>
  │           ├── <ProjectsPage>
  │           ├── <ProjectDetailPage>
  │           │   ├── <KanbanBoard>
  │           │   │   ├── <Column> (status column)
  │           │   │   │   └── <TaskCard> (draggable)
  │           │   │   └── <AddCardButton>
  │           │   ├── <SprintPlanningPanel>
  │           │   └── <ProjectSettings>
  │           ├── <TaskDetailPage> / <TaskModal>
  │           │   ├── <TaskHeader>
  │           │   ├── <TaskDescription>
  │           │   ├── <TaskMetadata> (assignee, priority, due date, tags)
  │           │   ├── <SubtaskList> + <AddSubtask>
  │           │   ├── <CommentSection>
  │           │   │   ├── <CommentList>
  │           │   │   └── <CommentInput>
  │           │   ├── <ActivityTimeline> (historial)
  │           │   └── <TaskActions> (edit, delete, move)
  │           ├── <SprintPage>
  │           │   ├── <SprintsList>
  │           │   └── <SprintDetail>
  │           ├── <TeamsPage>
  │           ├── <SettingsPage>
  │           └── <NotFoundPage>
  ├── <SocketProvider> (WebSocket)
  ├── <NotificationContainer> (Notistack)
  └── <ThemeProvider> (MUI)
```

### 3.2 Componentes Atómicos (Reusables)

- **`Button`** (MUI Button con variantes customizadas)
- **`TextField`** (MUI TextField + validación)
- **`Select`** (MUI Select para dropdowns)
- **`Chip`** (para tags/etiquetas)
- **`Avatar`** (para usuarios)
- **`Dialog`** (para modales)
- **`Drawer`** (para sidebars)
- **`Card`** (contenedores)
- **`Badge`** (contador de tareas/notificaciones)
- **`Menu`** (dropdown acciones)
- **`Tooltip`** (tooltips informativos)

---

## 4. Estructura de Carpetas

```
proyecto-mini-jira/
├── src/
│   ├── api/
│   │   ├── client.ts (axios instance, interceptores JWT)
│   │   ├── endpoints.ts (URL base, versionado)
│   │   └── hooks.ts (custom hooks para llamadas comunes)
│   │
│   ├── components/
│   │   ├── common/
│   │   │   ├── Button/
│   │   │   ├── TextField/
│   │   │   ├── Header/
│   │   │   └── Sidebar/
│   │   ├── features/
│   │   │   ├── KanbanBoard/
│   │   │   ├── TaskCard/
│   │   │   ├── TaskModal/
│   │   │   ├── CommentSection/
│   │   │   ├── SprintPlanning/
│   │   │   └── TeamSelector/
│   │   └── layouts/
│   │       └── MainLayout/
│   │
│   ├── pages/
│   │   ├── LoginPage.tsx
│   │   ├── SignupPage.tsx
│   │   ├── DashboardPage.tsx
│   │   ├── ProjectsPage.tsx
│   │   ├── ProjectDetailPage.tsx
│   │   ├── TaskDetailPage.tsx
│   │   ├── SprintPage.tsx
│   │   ├── TeamsPage.tsx
│   │   ├── SettingsPage.tsx
│   │   └── NotFoundPage.tsx
│   │
│   ├── store/
│   │   ├── index.ts (configuración Redux)
│   │   ├── slices/
│   │   │   ├── authSlice.ts (usuario, token, roles)
│   │   │   ├── uiSlice.ts (modales, notificaciones, sidebar)
│   │   │   └── filterSlice.ts (filtros Kanban)
│   │   └── api/
│   │       ├── projectsApi.ts (RTK Query)
│   │       ├── tasksApi.ts
│   │       ├── usersApi.ts
│   │       ├── sprintsApi.ts
│   │       ├── commentsApi.ts
│   │       └── teamsApi.ts
│   │
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useSocket.ts (WebSocket)
│   │   ├── useProject.ts
│   │   ├── useTask.ts
│   │   └── useNotification.ts (toasts)
│   │
│   ├── types/
│   │   └── index.ts (tipos TypeScript compartidos)
│   │
│   ├── utils/
│   │   ├── validators.ts (validaciones con Zod)
│   │   ├── formatters.ts (fechas, prioridades, etc)
│   │   ├── localStorage.ts (gestión de caché)
│   │   └── auth.ts (JWT, refresh token)
│   │
│   ├── styles/
│   │   ├── theme.ts (tema MUI customizado)
│   │   └── globals.css (estilos globales)
│   │
│   ├── context/
│   │   ├── SocketContext.tsx (WebSocket global)
│   │   └── AuthContext.tsx (si se necesita además de Redux)
│   │
│   ├── App.tsx (componente raíz, routing)
│   └── main.tsx (entry point Vite)
│
├── tests/
│   ├── unit/
│   │   ├── components.test.tsx
│   │   ├── hooks.test.ts
│   │   └── utils.test.ts
│   ├── integration/
│   │   └── flows.test.tsx
│   └── setup.ts (jest config, mocks)
│
├── public/
│   └── (assets estáticos, favicon)
│
├── .env.example (plantilla variables)
├── .env.local (local development, NO commitear)
├── .eslintrc.json (configuración ESLint)
├── .prettierrc (configuración Prettier)
├── jest.config.ts (configuración Jest)
├── vite.config.ts (configuración Vite)
├── tsconfig.json (TypeScript strict)
├── package.json
└── README.md
```

---

## 5. Reglas de Negocio del Frontend

### 5.1 Autenticación y Autorización

1. **Login y JWT**
   - Usuario ingresa email/password
   - Backend retorna `access_token` (JWT, ej: 15 min) + `refresh_token` (httpOnly cookie)
   - Access token se almacena en `localStorage` como `authToken`
   - Si access_token expira, se usa refresh_token para obtener uno nuevo automáticamente
   - Logout elimina token y redirige a `/login`

2. **Roles y Permisos (Client-side validation)**
   - **Admin**: Acceso completo (crear/editar/eliminar proyectos, usuarios, equipos)
   - **Project Manager**: Crear/editar proyectos propios, asignar tareas, definir sprints
   - **Developer**: Ver proyectos del equipo, editar tareas asignadas, comentar
   - **Viewer**: Solo lectura de proyectos/tareas (sin editar)
   - Frontend valida permisos UI: oculta botones/opciones según rol
   - Backend siempre valida servidor (autorización)

### 5.2 Gestión de Proyectos

1. **Crear Proyecto**
   - Solo Admin y Project Manager
   - Nombre (requerido, max 100 chars), descripción (max 500 chars)
   - Asignar equipo (Team)
   - Estado inicial: `active`

2. **Editar Proyecto**
   - Solo creador o Admin
   - Puede cambiar nombre, descripción, miembros del equipo

3. **Archivar Proyecto**
   - Solo Admin
   - Cambio de estado `active` → `archived`
   - Proyectos archivados no aparecen por defecto, opción "mostrar archivados"

### 5.3 Tablero Kanban

1. **Columnas fijas**
   - `Todo` (sin asignar o en backlog)
   - `In Progress` (trabajo activo)
   - `In Review` (en revisión)
   - `Done` (completado)

2. **Drag & Drop**
   - Arrastra tarjeta entre columnas
   - Actualiza estado de tarea (optimistic update en Redux, sincroniza con servidor)
   - Reorden dentro columna (persistir `order` field)
   - WebSocket notifica cambios a otros usuarios en tiempo real

3. **Filtrado**
   - Por asignado (yo, equipo, todas)
   - Por sprint (activo, futuro, sin sprint)
   - Por etiqueta (multi-select)
   - Por prioridad
   - Guardar filtros en `localStorage`

### 5.4 Tareas

1. **Crear Tarea**
   - Desde botón "+" en columna o formulario modal
   - Campos: título (requerido), descripción (markdown), prioridad (default: medium)
   - Asignar a usuario (opcional al crear)
   - Asignar a sprint (opcional)
   - Añadir etiquetas (opcional)
   - Fecha vencimiento (opcional, datepicker)

2. **Editar Tarea**
   - Solo asignado o Admin o PM del proyecto
   - Cambiar: título, descripción, prioridad, asignado, sprint, etiquetas, due_date
   - Cada cambio crea entry en Audit Log

3. **Subtareas**
   - Crear subtarea desde tarea padre
   - Subtarea: título, status (todo/in_progress/done), asignado
   - Estado padre = calculado (ej: si todas subtareas están done, padre puede auto-completarse)
   - Mostrar progreso: "2 de 3 subtareas completadas"

4. **Comentarios**
   - Usuarios pueden comentar en tareas (markdown support)
   - Editar propio comentario o Admin
   - Borrar (soft delete, ocultar contenido)
   - Likes/reacciones (contar)
   - WebSocket notifica nuevos comentarios a observadores

5. **Historial/Auditoría**
   - Timeline de cambios: "Juan cambió prioridad de Medium a High hace 2 horas"
   - Mostrar: quién, qué, cuándo
   - Solo lectura

### 5.5 Sprints

1. **Crear Sprint**
   - PM o Admin
   - Nombre (ej: "Sprint 1 - Q2 Planning")
   - Fechas: start_date, end_date
   - Estado inicial: `planned`

2. **Activar Sprint**
   - Cambiar estado `planned` → `active`
   - Solo 1 sprint activo por proyecto
   - Al activar, cargar tareas no completadas del sprint anterior (carry-over)

3. **Completar Sprint**
   - Estado `active` → `completed`
   - Tareas sin completar pueden movarse a siguiente sprint o backlog
   - Generar resumen de sprint (opcional: velocidad, burndown)

4. **Asignar Tareas a Sprint**
   - Drag & drop tarea a columna de sprint
   - O desde modal de tarea seleccionar sprint
   - Tareas sin sprint = backlog

### 5.6 Equipos

1. **Crear Equipo**
   - Solo Admin
   - Nombre, descripción
   - Asignar miembros (select usuarios)

2. **Gestionar Miembros**
   - Admin puede agregar/remover usuarios del equipo
   - Notificación a usuario cuando se agrega al equipo

3. **Equipo por Defecto**
   - Usuario puede tener equipo por defecto
   - Filtrar proyectos por equipo en dashboard

### 5.7 Etiquetas (Tags)

1. **Crear Etiqueta**
   - PM o Admin del proyecto
   - Nombre (max 50 chars), color (color picker)

2. **Usar Etiqueta**
   - Multi-select en formulario tarea
   - Filtrar por etiqueta en Kanban

### 5.8 Tiempo Real con WebSocket

1. **Conexión WebSocket**
   - Conectar al servidor cuando usuario hace login
   - Mantener conexión abierta
   - Reconnect automático si desconecta (exponential backoff)

2. **Eventos en Tiempo Real**
   - `task.updated`: Otra persona actualiza tarea → mostrar badge de actualización
   - `task.created`: Crear tarea en proyecto → agregar tarjeta al Kanban
   - `task.deleted`: Remover tarea
   - `comment.added`: Nuevo comentario en tarea abierta → agregar comentario al instante
   - `sprint.updated`: Cambios en sprint → actualizar vista
   - `user.online/offline`: Indicador de usuarios online en proyecto
   - Ignorar eventos propios (deduplicar por client_id)

3. **Optimistic Updates**
   - Actualizar UI inmediatamente tras acción usuario
   - Si falla, revertir y mostrar error
   - Evitar conflictos de concurrencia con Last-Write-Wins (o versioning si backend tiene)

### 5.9 Notificaciones

1. **Toast Notifications (Notistack)**
   - Éxito: "Tarea creada"
   - Error: "No se pudo actualizar la tarea"
   - Info: "Conectado a tiempo real"
   - Warning: "Cambios sin guardar"
   - Auto-dismiss: 4-6 segundos (configurables por tipo)

2. **Notificaciones en App**
   - Icono campanilla en Header
   - Badge con contador
   - Dropdown: últimas 10 notificaciones
   - Marcar como leído

### 5.10 Validaciones Frontend

1. **Formularios con React Hook Form + Zod**
   - Validar en tiempo real (onChange después de blur)
   - Mensajes de error claros y localizados
   - No permitir submit si hay errores

2. **Validaciones Específicas**
   - Email válido (RFC 5322 basic)
   - Contraseña: min 8 chars, mayúscula, número, especial
   - Fechas: start_date < end_date (para sprints)
   - Títulos únicos no validar frontend (backend decide)

### 5.11 Responsividad Mobile

1. **Breakpoints MUI**
   - xs: 0px
   - sm: 600px
   - md: 960px
   - lg: 1280px
   - xl: 1920px

2. **Adaptaciones Mobile**
   - Kanban: Scroll horizontal en xs/sm (cards más estrechas)
   - Sidebar: Drawer colapsable en sm (toggle hamburger)
   - Modales: Full-screen en xs/sm
   - Botones: Suficientemente grandes (48px mínimo)
   - Touch-friendly spacing (16-24px)

### 5.12 Caché y Sincronización

1. **RTK Query Strategy**
   - Cache por defecto: 60 segundos
   - Refetch on focus (si usuario cambia de pestaña/ventana)
   - Invalidate cache después de mutación
   - Progressive loading: skeletal UI mientras carga

2. **localStorage**
   - `authToken` (JWT)
   - `filters` (filtros activos)
   - `theme` (light/dark)
   - `lastProjectId` (volver al último proyecto abierto)

### 5.13 Error Handling

1. **Errores HTTP**
   - 401 Unauthorized: Limpiar token, redirigir a login
   - 403 Forbidden: Mostrar "No tienes permiso"
   - 404 Not Found: Mostrar "No encontrado"
   - 5xx Server Error: Reintentar (exponential backoff), mostrar error después de 3 intentos

2. **Validación Backend**
   - Mostrar mensajes de error del servidor en formulario o toast
   - Ej: "Email ya está registrado" → mostrar bajo campo email

---

## 6. Dependencias Detalladas

### Core
```json
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "typescript": "^5.3.0"
}
```

### State Management & API
```json
{
  "@reduxjs/toolkit": "^1.9.7",
  "react-redux": "^8.1.3",
  "@rtk-query/react": "^1.9.7",
  "axios": "^1.6.2"
}
```

### UI & Components
```json
{
  "@mui/material": "^5.14.15",
  "@mui/icons-material": "^5.14.15",
  "@mui/x-date-pickers": "^6.18.0",
  "notistack": "^3.0.1"
}
```

### Forms & Validation
```json
{
  "react-hook-form": "^7.48.0",
  "zod": "^3.22.4"
}
```

### Routing
```json
{
  "react-router-dom": "^6.20.0"
}
```

### Real-time
```json
{
  "socket.io-client": "^4.7.2"
}
```

### Drag & Drop
```json
{
  "react-beautiful-dnd": "^13.1.1"
}
```
o
```json
{
  "@dnd-kit/core": "^8.0.0",
  "@dnd-kit/sortable": "^8.0.0",
  "@dnd-kit/utilities": "^3.2.0"
}
```

### Utilities
```json
{
  "date-fns": "^3.0.0",
  "clsx": "^2.0.0",
  "lodash-es": "^4.17.21"
}
```

### Dev Dependencies
```json
{
  "vite": "^5.0.0",
  "@vitejs/plugin-react": "^4.2.0",
  "eslint": "^8.55.0",
  "eslint-config-prettier": "^9.1.0",
  "prettier": "^3.1.0",
  "@typescript-eslint/eslint-plugin": "^6.13.0",
  "@typescript-eslint/parser": "^6.13.0",
  "jest": "^29.7.0",
  "@testing-library/react": "^14.1.0",
  "@testing-library/jest-dom": "^6.1.5",
  "@types/jest": "^29.5.8",
  "ts-jest": "^29.1.1"
}
```

---

## 7. Decisiones Clave Registradas

| Decisión | Opción Elegida | Razón |
|---|---|---|
| Framework | React 18 + TypeScript | Popular, ecosistema maduro, type-safety |
| Build Tool | Vite | Velocidad, HMR instantáneo, moderno |
| UI Library | MUI 5 | Componentes pulidos, tema integrado, docs excelentes |
| State Management | Redux Toolkit + RTK Query | Robusto, caching inteligente, escalable |
| Autenticación | JWT (localStorage) + refresh (httpOnly) | Estándar industria, seguro |
| Tiempo Real | WebSocket (Socket.io) | Actualizaciones instantáneas, escalable |
| Drag & Drop | react-beautiful-dnd | Accesibilidad, UX fluido |
| Roles | 4 niveles (Admin, PM, Dev, Viewer) | Granularidad empresarial |
| Testing | Jest + React Testing Library | Estándar React, Unit + Integration |
| Contexto | Educativo/Portafolio | Best practices, documentación, WCAG AA |

---

## 8. Definiciones de Listo (Definition of Done)

### Componente
- [ ] TypeScript types completo
- [ ] Componente funcional con hooks
- [ ] Props documentadas con JSDoc
- [ ] Tests unitarios (mínimo: cases happy path + error)
- [ ] Accesibilidad: ARIA labels, keyboard navigation si aplica
- [ ] Responsive en xs/sm/md/lg
- [ ] Integración con MUI theme

### Feature
- [ ] Todos los componentes listos
- [ ] Integración backend (API calls, Redux slice)
- [ ] Tests de integración (flujo completo)
- [ ] Error handling (validaciones, HTTP errors)
- [ ] WebSocket events si aplica
- [ ] Loading states y skeleton loaders
- [ ] Documentación en README o JSDoc

### Release
- [ ] Todos los features testeados
- [ ] Build prodcción sin warnings
- [ ] Performance: Lighthouse score > 80
- [ ] No console errors/warnings
- [ ] Variables de entorno documentadas

---

## 9. Notas Importantes

1. **Backend API Contract**: Se debe crear/validar OpenAPI/Postman antes de avanzar mucho en frontend. Las rutas y payloads deben coincidir exactamente.

2. **WebSocket Connection**: Se inicializa en `<App>` tras login éxitoso y desconecta en logout. Usar context para compartir socket instance.

3. **Error Boundaries**: Implementar React Error Boundary en layout principal para capturar errores de componentes.

4. **Performance**: Usar `React.memo` en `TaskCard` y `CommentList` para evitar re-renders innecesarios. Implementar code-splitting en rutas principales.

5. **Accessibilidad**: Todos los modales, drawers, dropdowns deben tener focus management. Botones y campos deben ser navegables con teclado.

6. **Localización**: Aunque el MVP es en inglés, estructura strings en `i18n` files para facilitar futura localización a español.

---

**Status**: ✅ Listo para scaffolding e implementación  
**Próximo Paso**: Confirmación del usuario → Ejecución del scaffolding (crear proyecto, instalar dependencias, estructura de carpetas)
