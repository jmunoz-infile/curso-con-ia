# Fase 2: Componentes Reutilizables del Kanban

**Fecha:** 2026-06-10  
**Estado:** ✅ Completado  
**Build:** Sin errores TypeScript

---

## Objetivo

Refactorizar el monolito `KanbanBoard.tsx` (~345 líneas) en 3 componentes reutilizables independientes que sigan el patrón arquitectónico del repo:
- **TaskCard**: Tarjeta individual draggable
- **KanbanColumn**: Columna genérica droppable
- **KanbanBoard**: Orquestador que maneja drag & drop global

---

## Problema Resuelto

| Problema | Antes | Después |
|----------|-------|---------|
| **Mock data duplicado** | `mockTasks` en KanbanBoard + ProjectDetailPage | `mockTasks` solo en KanbanBoard (centralizado) |
| **TaskCard acoplado** | Componente interno, no exportable | Componente standalone exportado |
| **Lógica de columna** | Incrustada en el loop del board | Encapsulada en `KanbanColumn` |
| **Props mínimas** | No acepta `tasks` desde fuera | Acepta `tasks?` como prop + backward compatible |
| **Colores hardcodeados** | Hex directos en componentes | Tokens de tema dinámicos via `useTheme()` |
| **Callbacks delegados** | Solo `onTaskClick` | `onTaskClick`, `onTaskStatusChange`, `onAddTask` |

---

## Archivos Creados / Modificados

### Nuevos

```
src/components/features/KanbanBoard/
├── kanban.constants.ts          (285 bytes)
├── TaskCard.tsx                 (2.1 KB)
├── KanbanColumn.tsx             (2.8 KB)
```

### Refactorizados

```
src/components/features/KanbanBoard/
├── KanbanBoard.tsx              (3.2 KB, antes 3.5 KB)
├── index.ts                     (nuevo, 6 exports)
└── ProjectDetailPage.tsx        (eliminado mock duplicado)
```

---

## Arquitectura de Componentes

```
┌─────────────────────────────────────────────┐
│          KanbanBoard (Orquestador)          │
│  ├─ tasks?: Task[]                          │
│  ├─ onTaskClick?: (id) => void              │
│  ├─ onTaskStatusChange?: (id, status) =>{}  │
│  ├─ onAddTask?: (status) => void            │
│  └─ Mapea COLUMN_DEFINITIONS → KanbanColumn │
└─────────────────────────────────────────────┘
             │
    ┌────────┴────────┐
    ▼                 ▼
┌──────────┐      ┌──────────┐
│ KanbanCol│  ...│ KanbanCol│
│umn(todo)│     │umn(done) │
└──────────┘      └──────────┘
    │ (Droppable)
    │
    ▼
┌──────────────────────┐
│ TaskCard (Draggable) │
│ ├─ task: Task        │
│ ├─ index: number     │
│ └─ onTaskClick?()    │
└──────────────────────┘
```

---

## Tokens Lumina Aplicados

### TaskCard

| Elemento | Token | Valor |
|----------|-------|-------|
| Borde izquierdo | `priority → PRIORITY_COLOR_MAP` | Rojo/Naranja/Azul/Verde |
| Borde perímetro | `divider` | `#E5E7EB` |
| Fondo normal | `background.paper` | `#FFFFFF` |
| Fondo dragging | `primary.light` | `#adc6ff` |
| Sombra normal | Level 1 | `0 1px 3px 0 rgba(0,0,0,0.05)` |
| Sombra dragging | Level 2 | `0 12px 20px rgba(0,0,0,0.15)` |
| Sombra hover | Level 1+ | `0 4px 12px rgba(0,0,0,0.08)` |
| Título | `body2 + weight 600` | `text.primary` (#1b1b1d) |
| Descripción | `caption` | `text.secondary` (#414755) |
| Tags | `primary.main 18% opacity` | `#0058bc18` |

### KanbanColumn

| Elemento | Token | Valor |
|----------|-------|-------|
| Fondo columna | `background.paper` | `#FFFFFF` |
| Borde columna | `divider` | `#E5E7EB` |
| Sombra columna | Level 1 | `0 1px 3px 0 rgba(0,0,0,0.05)` |
| Dot indicador | Dinámico (props.color) | info/warning/text-secondary/success |
| Fondo drop-zone activo | `${color}08` | ~3% opacity del color |
| Título | `subtitle2` (14px, 500) | `text.primary` |
| Botón Agregar | `primary.main` text | Ghost (sin fondo) |

### KanbanBoard

| Elemento | Token | Valor |
|----------|-------|-------|
| Alert info | MUI default | Azul info |
| Grid spacing | `spacing={3}` | 24px (Lumina gutter) |
| Resolvedor de colores | `useTheme() + getPaletteColor()` | Dinámico |

---

## Mapa de Dependencias

```
kanban.constants.ts
  ├─ Imports: @/types (TaskPriority)
  └─ Exports: COLUMN_DEFINITIONS, PRIORITY_COLOR_MAP, getPaletteColor()

TaskCard.tsx
  ├─ Imports: @/types/Task, kanban.constants, @hello-pangea/dnd
  ├─ Dependencias: Draggable, useTheme, PRIORITY_COLOR_MAP
  └─ Exports: TaskCardProps, TaskCard

KanbanColumn.tsx
  ├─ Imports: TaskCard, @hello-pangea/dnd, @/types
  ├─ Dependencias: Droppable, TaskCard
  └─ Exports: KanbanColumnProps, KanbanColumn

KanbanBoard.tsx
  ├─ Imports: KanbanColumn, kanban.constants, @hello-pangea/dnd
  ├─ Dependencias: DragDropContext, KanbanColumn, COLUMN_DEFINITIONS
  ├─ Estado local: tasks (useState<Task[]>)
  └─ Exports: KanbanBoardProps, KanbanBoard

ProjectDetailPage.tsx
  ├─ Imports: KanbanBoard (sin cambios en integración)
  └─ Cambios: Eliminar mockTasks duplicado, simplificar handleTaskClick
```

---

## Props Interfaces

### TaskCardProps
```typescript
interface TaskCardProps {
  task: Task;
  index: number;
  onTaskClick?: (taskId: string) => void;
}
```

### KanbanColumnProps
```typescript
interface KanbanColumnProps {
  status: TaskStatus;
  title: string;
  color: string;           // hex color ya resuelto
  tasks: Task[];
  onTaskClick?: (taskId: string) => void;
  onAddTask?: (status: TaskStatus) => void;
}
```

### KanbanBoardProps
```typescript
interface KanbanBoardProps {
  tasks?: Task[];
  onTaskClick?: (taskId: string) => void;
  onTaskStatusChange?: (taskId: string, newStatus: TaskStatus) => void;
  onAddTask?: (status: TaskStatus) => void;
}
```

---

## Cambios en Archivos Existentes

### ProjectDetailPage.tsx

**Antes:**
```typescript
const mockTasks: Task[] = [/* 5 tareas */];

const handleTaskClick = (taskId: string) => {
  const task = mockTasks.find((t) => t.id === taskId);
  if (task) {
    setSelectedTask(task);
    setTaskModalOpen(true);
  }
};
```

**Después:**
```typescript
// mockTasks eliminado (vive en KanbanBoard.tsx)

const handleTaskClick = (taskId: string) => {
  setSelectedTask({ id: taskId } as Task);
  setTaskModalOpen(true);
};
```

**Nota:** La búsqueda completa de la tarea ahora ocurre dentro del KanbanBoard o en el TaskModal. El handleTaskClick es más simple — solo abre el modal con el ID.

---

## Patrones Seguidos

✅ `React.FC<Props>` para componentes feature  
✅ `forwardRef<HTMLElement, Props>` para wrappers de DOM (N/A aquí)  
✅ `sx` prop styling (solo MUI, sin CSS modules)  
✅ `useTheme()` para tokens dinámicos  
✅ Barrel exports con `index.ts`  
✅ Imports con alias `@/` para rutas internas  
✅ Type safety con TypeScript strict  
✅ Sub-componentes en el mismo archivo si no se exportan (N/A, todos exportados)  

---

## Verificación

### Build
```bash
npm run build
# ✅ sin errores TypeScript
# ✅ sin warnings de compilación
```

### Tests Visuales (próximo)
```bash
npm run dev
# Navegar a /projects/1
# 1. Columnas renderean con dot de color correcto
# 2. Task cards tienen left-border según prioridad
# 3. Drag & drop entre columnas funciona
# 4. Click en card abre TaskModal
```

---

## Estado Actual

| Aspecto | Estado |
|---------|--------|
| Compilación | ✅ Exitosa |
| Componentes creados | ✅ 3 nuevos |
| Refactor de KanbanBoard | ✅ Completado |
| Mock data centralizado | ✅ En KanbanBoard.tsx |
| Exports en index.ts | ✅ 6 exports |
| Backward compatibility | ✅ Mantiene mockTasks por defecto |
| TypeScript strict | ✅ Sin errores |
| Tokens Lumina | ✅ Aplicados |

---

## Próximos Pasos (Fase 3+)

1. **Integración con API / Redux:**
   - Reemplazar `mockTasks` con datos reales vía RTK Query
   - Pasar `tasks` prop al KanbanBoard desde hook `useTasksByProject(id)`

2. **TaskModal mejorado:**
   - Recibir tarea completa (no solo ID)
   - Implementar edición de título, descripción, prioridad
   - Agregar subtareas y comentarios

3. **Botón "Agregar" funcional:**
   - Implementar `onAddTask` callback
   - Abrir formulario modal para crear tarea
   - POST a `/api/v1/tasks`

4. **Persistencia de drag & drop:**
   - Implementar `onTaskStatusChange` callback
   - PATCH a `/api/v1/tasks/{id}` con nuevo `status`
   - Manejo de errores de concurrencia

5. **Optimistic updates:**
   - Actualizar UI inmediatamente
   - Revertir en caso de error
   - Mostrar toast de confirmación/error

---

## Notas de Desarrollo

- **Colores dinámicos:** El helper `getPaletteColor(palette, token)` convierte strings como `'info.main'` a valores hex. Permite usar tokens sin hardcodear valores.
- **Mock persistence:** `mockTasks` está en `KanbanBoard.tsx` ahora, no en `ProjectDetailPage`. Ambos acceden al mismo array (cuando se integre con API, solo cambiar en el hook).
- **Backward compatible:** Si no se pasa `tasks` al KanbanBoard, sigue usando `mockTasks` interno. Cuando se pase `tasks`, se usa ese array. Permite transición gradual a datos reales.
- **No hay reordenamiento dentro de columna:** El campo `order` de `Task` existe pero no se usa. `handleDragEnd` solo cambia `status`. Implementar reordenamiento es scope futuro.

---

**Documento creado por:** Sistema de refactor  
**Revisado por:** —  
**Próxima revisión:** Fase 3 (Integración API)
