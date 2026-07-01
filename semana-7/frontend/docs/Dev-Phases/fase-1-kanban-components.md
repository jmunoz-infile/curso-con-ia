# Fase 1.1 — Componentes Kanban

**Proyecto:** Mini Jira  
**Estado:** Completado  
**Fecha:** 2026-06-22  
**Cubre tareas:** 1.6, 1.8, 1.9 de `fase-1-mvp.md`

---

## Objetivo

Diseñar y generar los componentes reutilizables del tablero Kanban:
`TicketCard` (tarjeta arrastrable) · `KanbanColumn` (columna genérica por estado) · `KanbanBoard` (orquestador DnD) · `FilterBar` (barra de filtros completa).

---

## Inventario Final

| Componente | Archivo | Acción |
|---|---|---|
| `TicketCard` | `src/components/ticket/TicketCard/index.tsx` | Sin cambios — ya estaba completo |
| `KanbanColumn` | `src/components/board/KanbanColumn/index.tsx` | Sin cambios — ya estaba completo |
| `KanbanBoard` | `src/components/board/KanbanBoard/index.tsx` | **Creado** — extraído de `BoardPage` |
| `FilterBar` | `src/components/board/FilterBar/index.tsx` | **Ampliado** — 3 filtros añadidos |
| `BoardPage` | `src/pages/BoardPage/index.tsx` | **Refactorizado** — delega DnD a `KanbanBoard` |

---

## Árbol de Dependencias

```
BoardPage
├── FilterBar  (props: users)
└── KanbanBoard  (props: tickets, onEstadoChange)
    ├── DndContext  (@dnd-kit/core)
    ├── KanbanColumn  ×4  (props: estado, label, color, tickets)
    │   ├── TicketCard  (props: ticket, isDragOverlay?)
    │   │   ├── PriorityBadge   → ui/Badge
    │   │   ├── Avatar          → ui/Avatar
    │   │   └── Tag             → ui/Tag
    │   └── EmptyState          → ui/EmptyState
    └── DragOverlay > TicketCard (isDragOverlay=true)
```

---

## Props de cada componente

### `TicketCard`
```ts
interface Props {
  ticket: Ticket
  isDragOverlay?: boolean   // activa estilos rotate + scale, desactiva listeners
}
```

### `KanbanColumn`
```ts
interface Props {
  estado: EstadoTicket      // id del droppable
  label: string             // "Por Hacer", "En Progreso"…
  tickets: Ticket[]
  color: string             // hex del token status-* correspondiente
}
```

### `KanbanBoard`
```ts
interface Props {
  tickets: Ticket[]         // ya filtrados por BoardPage
  onEstadoChange: (id: string, estado: EstadoTicket, version: number) => Promise<void>
}
```
Maneja internamente: `localTickets` (optimista), `activeDragTicket`, sensores DnD.  
Re-lanza la excepción de `onEstadoChange` para que `BoardPage` pueda mostrar toasts de error.

### `FilterBar`
```ts
interface Props {
  users: Usuario[]          // para el select de asignado_a
}
```
Campos controlados vía `useUIStore`: `estado`, `prioridad`, `asignado_a`, `etiqueta`, `busqueda`.

---

## Tokens de Design System aplicados

### `TicketCard`
| Token | Clase Tailwind | Uso |
|---|---|---|
| `surface-container-lowest` | `bg-surface-container-lowest` | Fondo |
| `outline-variant` | `border-outline-variant` | Borde reposo |
| `primary` | `hover:border-primary/30` | Borde hover |
| `on-surface` | `text-on-surface` | Título |
| `on-surface-variant` | `text-on-surface-variant` | Descripción, meta |
| `error` | `text-error` | Fecha vencida |
| `shadow-sm/md/lg` | — | Reposo / hover / drag |

### `KanbanColumn`
| Token | Clase Tailwind | Uso |
|---|---|---|
| `surface-container-low` | `bg-surface-container-low` | Fondo columna |
| `surface-container-high` | `bg-surface-container-high` | Fondo drag-over |
| `on-surface` | `text-on-surface` | Título |
| `on-surface-variant` | `text-on-surface-variant` | Contador + botón + |
| `status-{todo/progress/review/done}` | `style={{ backgroundColor: color }}` | Dot de estado |

### `FilterBar`
| Token | Clase Tailwind | Uso |
|---|---|---|
| `surface-container-lowest` | `bg-surface-container-lowest` | Fondo controles |
| `outline-variant` | `border-outline-variant` | Borde reposo |
| `primary` | `focus:border-primary focus:ring-primary/20` | Focus |
| `on-surface-variant` | `text-on-surface-variant` | Icono lupa, placeholder |

---

## Decisiones de Arquitectura

### DnD extraído de `BoardPage` → `KanbanBoard`
`BoardPage` era responsable de la página Y del drag-and-drop. Al extraer `KanbanBoard`:
- `BoardPage` = página: filtrado, modales, llamadas API, toasts.
- `KanbanBoard` = orquestador DnD puro: estado local optimista, sensores, overlay.

El contrato entre ambos es un único callback `onEstadoChange` que re-lanza en caso de error, permitiendo que `KanbanBoard` haga rollback de `localTickets` y `BoardPage` muestre el toast correspondiente (409 / 403).

### `FilterBar` recibe `users` como prop (no usa hook)
`FilterBar` no llama a `useUsers()` internamente porque `BoardPage` ya carga los usuarios para `TicketModal`. Evita una segunda llamada HTTP y mantiene una única fuente de verdad.

### Columnas definidas en `KanbanBoard` (no en `BoardPage`)
El array `COLUMNS` y el `Set` `COLUMN_STATES` viven en `KanbanBoard` porque son detalles de implementación del drag-and-drop. `BoardPage` no necesita conocer la lista de columnas.

---

## Comportamiento de Drag & Drop

| Escenario | Resultado |
|---|---|
| Soltar en columna diferente | `localTickets` actualizado optimistamente → `onEstadoChange()` → si falla, rollback |
| Reordenar dentro de la misma columna | `arrayMove` local, sin llamada API |
| Soltar fuera de una columna válida | Rollback a `tickets` prop |
| Error 409 | Toast: "Alguien más editó este ticket…", formulario sin resetear |
| Error 403 | Toast: "No tienes permisos para cambiar el estado…" |

---

## Filtros del `FilterBar`

| Campo | Control | Valor por defecto |
|---|---|---|
| `estado` | `<select>` | `'todos'` |
| `prioridad` | `<select>` | `'todas'` |
| `asignado_a` | `<select>` con usuarios | `'cualquiera'` |
| `etiqueta` | `<input type="text">` | `''` |
| `busqueda` | `<input type="search">` + icono lupa | `''` |

`resetFilters()` del `uiStore` devuelve todos a sus valores por defecto.

---

## Verificación

```bash
cd Proyecto
npm run build     # tsc -b + vite build — 0 errores TS
npm run dev       # localhost:5173 — verificar manualmente:
                  #   drag entre columnas
                  #   filtros por asignado, etiqueta y búsqueda
                  #   botón "+" en columna abre modal con estado pre-seleccionado
```

> `npx vitest run` falla por restricción de entorno (Node 20.4 — `styleText` requiere ≥20.12). No relacionado con estos cambios.
