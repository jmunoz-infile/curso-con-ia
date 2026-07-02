# Base de Datos — Mini Jira

> Fuente: `frontend/docs/init_db.sql`
> Motor: PostgreSQL 15/16 via Supabase
> Generado: 2026-07-01

---

## 1. Diagrama ERD

```mermaid
erDiagram
    AUTH_USERS {
        UUID id PK
        TEXT email
        TEXT encrypted_password
        TIMESTAMPTZ email_confirmed_at
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
        JSONB raw_app_meta_data
        JSONB raw_user_meta_data
        TEXT aud
        TEXT role
    }

    USUARIOS {
        UUID id PK
        TEXT nombre
        TEXT email
        rol_usuario rol
        tema_usuario tema
        BOOLEAN activo
        TIMESTAMPTZ creado_en
    }

    TICKETS {
        UUID id PK
        TEXT titulo
        TEXT descripcion
        estado_ticket estado
        prioridad_ticket prioridad
        UUID creado_por FK
        UUID asignado_a FK
        DATE fecha_vcto
        TEXT[] etiquetas
        BOOLEAN archivado
        TIMESTAMPTZ archivado_en
        TIMESTAMPTZ creado_en
        TIMESTAMPTZ actualizado_en
        INTEGER version
    }

    COMENTARIOS {
        UUID id PK
        UUID ticket_id FK
        UUID autor_id FK
        TEXT cuerpo
        TIMESTAMPTZ creado_en
    }

    AUTH_USERS ||--|| USUARIOS : "extiende (ON DELETE CASCADE)"
    USUARIOS ||--o{ TICKETS : "crea (creado_por)"
    USUARIOS |o--o{ TICKETS : "es asignado (asignado_a)"
    TICKETS ||--o{ COMENTARIOS : "tiene (ON DELETE CASCADE)"
    USUARIOS ||--o{ COMENTARIOS : "escribe (autor_id)"
```

---

## 2. Tabla de Referencia de Esquema

### Tipos ENUM

| Tipo | Valores |
|---|---|
| `rol_usuario` | `'admin'`, `'user'` |
| `tema_usuario` | `'light'`, `'dark'` |
| `estado_ticket` | `'por_hacer'`, `'en_progreso'`, `'review'`, `'listo'` |
| `prioridad_ticket` | `'alta'`, `'media'`, `'baja'` |

---

### Tabla: `public.usuarios`

| Columna | Tipo | Constraints |
|---|---|---|
| `id` | `UUID` | PK, FK → `auth.users(id)` ON DELETE CASCADE, NOT NULL |
| `nombre` | `TEXT` | NOT NULL |
| `email` | `TEXT` | NOT NULL, UNIQUE |
| `rol` | `rol_usuario` | NOT NULL, DEFAULT `'user'` |
| `tema` | `tema_usuario` | NOT NULL, DEFAULT `'light'` |
| `activo` | `BOOLEAN` | NOT NULL, DEFAULT `TRUE` |
| `creado_en` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` |

RLS habilitado. Políticas: usuarios activos visibles para todos los autenticados; admin ve todos; cada usuario actualiza su propio perfil; solo admin inserta y actualiza cualquier perfil.

---

### Tabla: `public.tickets`

| Columna | Tipo | Constraints |
|---|---|---|
| `id` | `UUID` | PK, NOT NULL, DEFAULT `gen_random_uuid()` |
| `titulo` | `TEXT` | NOT NULL, CHECK `char_length BETWEEN 1 AND 200` |
| `descripcion` | `TEXT` | nullable |
| `estado` | `estado_ticket` | NOT NULL, DEFAULT `'por_hacer'` |
| `prioridad` | `prioridad_ticket` | NOT NULL, DEFAULT `'media'` |
| `creado_por` | `UUID` | NOT NULL, FK → `public.usuarios(id)` |
| `asignado_a` | `UUID` | nullable, FK → `public.usuarios(id)` |
| `fecha_vcto` | `DATE` | nullable |
| `etiquetas` | `TEXT[]` | NOT NULL, DEFAULT `'{}'`, CHECK `cardinality <= 5` |
| `archivado` | `BOOLEAN` | NOT NULL, DEFAULT `FALSE` |
| `archivado_en` | `TIMESTAMPTZ` | nullable |
| `creado_en` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` |
| `actualizado_en` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()`, actualizado por trigger |
| `version` | `INTEGER` | NOT NULL, DEFAULT `1` |

Trigger activo: `trg_tickets_actualizado_en` — ejecuta `fn_set_actualizado_en()` en cada `BEFORE UPDATE`, estableciendo `actualizado_en = NOW()` automáticamente.

RLS habilitado. Políticas: todos los autenticados ven tickets no archivados; cada usuario ve sus propios archivados; admin ve todos; creador puede crear; creador o asignado puede editar; admin edita cualquiera. No existe `DELETE` físico en v1.

Índices parciales (solo filas con `archivado = FALSE`): `estado`, `prioridad`, `asignado_a`, `fecha_vcto`. Índice completo: `creado_por`. Índice parcial por `actualizado_en` donde `estado = 'listo'` (métricas del dashboard).

---

### Tabla: `public.comentarios`

| Columna | Tipo | Constraints |
|---|---|---|
| `id` | `UUID` | PK, NOT NULL, DEFAULT `gen_random_uuid()` |
| `ticket_id` | `UUID` | NOT NULL, FK → `public.tickets(id)` ON DELETE CASCADE |
| `autor_id` | `UUID` | NOT NULL, FK → `public.usuarios(id)` |
| `cuerpo` | `TEXT` | NOT NULL, CHECK `char_length BETWEEN 1 AND 2000` |
| `creado_en` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` |

RLS habilitado. Políticas: todos los autenticados leen; cualquier autenticado comenta (con `autor_id = auth.uid()`); cada usuario edita y elimina sus propios comentarios; admin edita y elimina cualquiera.

Índice compuesto: `(ticket_id, creado_en ASC)` para carga cronológica al abrir un ticket.

---

## 3. Decisiones de Diseño

### Soft Delete via columnas `archivado` y `archivado_en`

El schema implementa eliminación lógica sobre la tabla `tickets`. La columna `archivado BOOLEAN NOT NULL DEFAULT FALSE` actúa como bandera de estado, y `archivado_en TIMESTAMPTZ` registra el instante exacto del archivado para auditoría y posible restauración.

Desde el punto de vista del usuario, el botón en la interfaz se etiqueta "Eliminar", pero la operación real es un `PATCH` que establece `archivado = TRUE`. Los tickets archivados quedan excluidos de los índices parciales del board (`WHERE archivado = FALSE`) y de las políticas RLS que rigen la visibilidad general. Solo el administrador puede consultar y revertir tickets archivados; el creador únicamente puede ver los propios. No existe ninguna operación `DELETE` física sobre tickets en esta versión.

### Control de Concurrencia Optimista via columna `version`

El schema no incluye una tabla de bloqueo pesimista (`ticket_locks`). En su lugar, implementa **bloqueo optimista** mediante la columna `version INTEGER NOT NULL DEFAULT 1` en `tickets`.

El flujo es el siguiente: cuando un cliente abre un ticket para editar, almacena el valor actual de `version`. Al enviar los cambios vía `PATCH /tickets/:id`, incluye ese valor en el payload. El servidor compara el `version` recibido contra el almacenado; si no coinciden (otro usuario modificó el ticket mientras tanto), responde con HTTP 409. En ese caso, el frontend muestra un toast de error sin descartar los cambios del usuario. La columna `version` se incrementa en cada actualización exitosa.

Este mecanismo es adecuado para el volumen y frecuencia de ediciones esperadas en un equipo pequeño: evita conflictos de escritura simultánea sin el coste de transacciones con bloqueos explícitos.

### Ausencia de `ticket_locks` y `audit_log`

Las tablas `ticket_locks` y `audit_log` **no están presentes en el schema actual (v1)**:

- No existe tabla de bloqueo pesimista; la concurrencia se gestiona de forma optimista (ver sección anterior).
- No existe tabla de log de auditoría inmutable. La trazabilidad de cambios se cubre parcialmente con `actualizado_en` (timestamp de última modificación, actualizado por trigger) y con los comentarios como registro conversacional. Una tabla `audit_log` inmutable (sin `UPDATE`/`DELETE`) queda fuera del alcance de esta versión.

### Función Helper `es_admin()` con SECURITY DEFINER

La función `public.es_admin()` centraliza la lógica de verificación de rol administrador para todas las políticas RLS. Se declara `SECURITY DEFINER STABLE`, lo que significa que se ejecuta con los permisos del dueño de la función (no del usuario que la invoca), evitando que las políticas sean eludidas por un llamante con privilegios restringidos. Esta función es reutilizada por múltiples políticas en las tres tablas, garantizando consistencia y un único punto de mantenimiento.

### Integración con Supabase Auth

La tabla `public.usuarios` no gestiona autenticación directamente. Actúa como extensión del perfil sobre `auth.users` de Supabase Auth: su `id` es FK a `auth.uid()` con `ON DELETE CASCADE`. Esto separa las responsabilidades: Supabase Auth maneja credenciales, sesiones y JWT; `public.usuarios` almacena datos de perfil de aplicación (nombre, rol, tema, estado activo).
