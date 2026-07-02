# Diagramas Técnicos — Mini Jira v1

**Versión:** 1.0  
**Fecha:** 2026-07-01  
**Fuentes:** `frontend/docs/api-contract.md`, `frontend/docs/specs.md`, `backend/src/app/api/`

---

## Diagrama 1 — Flujo de Autenticación JWT

```mermaid
sequenceDiagram
    autonumber
    participant U as Usuario
    participant FE as Frontend
    participant API as API (Next.js)
    participant SB as Supabase

    U->>FE: Ingresa email + password y envía formulario
    FE->>API: POST /api/v1/auth/login<br/>{ email, password }
    API->>SB: SELECT usuarios WHERE email = ?<br/>(incluye password_hash)
    SB-->>API: Fila del usuario (o vacía)

    alt Credenciales inválidas o usuario no encontrado
        API-->>FE: 401 INVALID_CREDENTIALS
        FE-->>U: Muestra mensaje de error genérico
    else Cuenta desactivada (activo: false)
        API-->>FE: 403 FORBIDDEN – Cuenta desactivada
        FE-->>U: Muestra mensaje de cuenta inactiva
    else Credenciales correctas y cuenta activa
        API->>API: bcrypt.compare(password, password_hash)
        API->>API: signToken({ sub, email, rol })<br/>TTL: 8 horas
        API-->>FE: 200 OK<br/>{ data: { token: "<jwt>", user: { id, nombre, email, rol, tema, ... } } }
        FE->>FE: Guarda token en localStorage<br/>Inicializa authStore (Zustand)<br/>Aplica tema (light/dark) en document
        FE-->>U: Redirige a /board
    end
```

---

## Diagrama 2 — Mover Ticket Entre Columnas (Bloqueo Pesimista)

```mermaid
sequenceDiagram
    autonumber
    participant FE as Frontend
    participant API as API (Next.js)
    participant TL as TicketLock<br/>(tabla ticket_locks)
    participant SB as Supabase<br/>(tickets)
    participant AL as AuditLog<br/>(tabla audit_log)

    FE->>API: POST /api/v1/tickets/:id/lock<br/>Authorization: Bearer <jwt>
    API->>TL: SELECT ticket_locks WHERE ticket_id = ? AND expires_at > now()

    alt Lock activo de otro usuario
        TL-->>API: Registro con user_id distinto
        API-->>FE: 409 CONFLICT<br/>{ blocker_nombre, expires_at }
        FE-->>FE: Muestra aviso "Ticket bloqueado por <nombre>"
    else Sin lock activo (o lock expirado)
        TL-->>API: Sin resultado
        API->>TL: UPSERT ticket_locks<br/>{ ticket_id, user_id, expires_at: now + 5min }
        TL-->>API: Lock creado
        API-->>FE: 201 Created – Lock concedido

        FE->>API: PATCH /api/v1/tickets/:id<br/>{ estado: "nuevo_estado", version: N }
        API->>API: requireAuth → verifica JWT<br/>Comprueba permisos (owner o admin)
        API->>SB: RPC patch_ticket_atomic<br/>p_version = N, p_estado = "nuevo_estado"

        alt Versión desactualizada (conflicto optimista)
            SB-->>API: Error CONFLICT (version mismatch)
            API-->>FE: 409 CONFLICT<br/>"El ticket fue modificado. Recarga y vuelve a guardar."
        else Version coincide
            SB->>SB: UPDATE tickets SET estado = ?, version = N+1
            SB->>AL: INSERT audit_log<br/>{ ticket_id, user_id, campo: "estado",<br/>valor_anterior, valor_nuevo, creado_en }
            SB-->>API: Operación atómica exitosa
            API->>SB: SELECT tickets JOIN usuarios (para response)
            SB-->>API: Ticket actualizado con joins
            API->>TL: DELETE ticket_locks WHERE ticket_id = ? AND user_id = ?
            TL-->>API: Lock liberado
            API-->>FE: 200 OK – Ticket actualizado completo
            FE->>FE: Mueve tarjeta a nueva columna en el board<br/>Actualiza estado local (useTickets)
        end
    end
```

---

## Diagrama 3 — Ciclo de Vida de un Ticket

```mermaid
flowchart LR
    subgraph Creacion["Creación"]
        C([POST /tickets\nCreado por usuario\nestado inicial: por_hacer])
    end

    subgraph Estados["Estados del Ticket"]
        TODO["TODO\npor_hacer"]
        PROGRESS["IN PROGRESS\nen_progreso"]
        REVIEW["REVIEW\nreview"]
        DONE["DONE\nlisto"]
    end

    subgraph Lock["Pessimistic Lock"]
        L_ACQ["Adquirir Lock\nPOST /tickets/:id/lock\nexpires_at: now + 5 min"]
        L_REL["Liberar Lock\nDELETE /tickets/:id/lock"]
        L_CONF["Lock en uso\n(otro usuario)\n→ 409 CONFLICT"]
    end

    subgraph Auditoria["Registro de Auditoría"]
        AUDIT["AuditLog\nINSERT audit_log\ncampo: estado\nvalor_anterior → valor_nuevo"]
    end

    subgraph Archivo["Archivado"]
        ARCH["Archivado\narchivado: true\n(soft-delete)"]
        RESTORE["Restaurar\nsolo admin\narchivado: false"]
    end

    C --> TODO

    TODO -->|"Usuario solicita mover\n(drag & drop / botón)"| L_ACQ
    PROGRESS -->|"Usuario solicita mover\n(drag & drop / botón)"| L_ACQ
    REVIEW -->|"Usuario solicita mover\n(drag & drop / botón)"| L_ACQ

    L_ACQ -->|"Lock libre"| L_ACQ_OK(["Lock concedido\n201 Created"])
    L_ACQ -->|"Ticket bloqueado"| L_CONF

    L_ACQ_OK -->|"PATCH /tickets/:id\n{ estado, version }"| VERSION{{"version\ncoinicide??"}}

    VERSION -->|"No → 409 Conflict\n(bloqueo optimista)"| FE_ERROR(["Frontend muestra\naviso de conflicto\nLock NO liberado"])
    VERSION -->|"Sí → UPDATE atómico"| AUDIT

    AUDIT -->|"Registra cambio\nen audit_log"| CAMBIO_ESTADO["Actualiza estado\nversion N+1"]

    CAMBIO_ESTADO -->|"TODO → IN_PROGRESS"| PROGRESS
    CAMBIO_ESTADO -->|"IN_PROGRESS → REVIEW"| REVIEW
    CAMBIO_ESTADO -->|"REVIEW → DONE"| DONE

    CAMBIO_ESTADO --> L_REL
    L_REL -->|"Lock liberado\n204 No Content"| FE_OK(["Frontend actualiza\nel board"])

    TODO -->|"PATCH { archivado: true }"| ARCH
    PROGRESS -->|"PATCH { archivado: true }"| ARCH
    REVIEW -->|"PATCH { archivado: true }"| ARCH
    DONE -->|"PATCH { archivado: true }"| ARCH

    ARCH -->|"Solo admin"| RESTORE
    RESTORE --> TODO
```

---

## Notas de Implementación

| Concepto | Detalle |
|---|---|
| JWT TTL | 8 horas. Firmado con `signToken({ sub, email, rol })`. |
| Lock timeout | 5 minutos (`LOCK_TIMEOUT_MINUTES = 5`). Se renueva automáticamente si el mismo usuario solicita el lock. |
| Concurrencia | Doble capa: lock pesimista (tabla `ticket_locks`) + control optimista (campo `version` en `tickets`). |
| Atomicidad | El UPDATE de estado y el INSERT en `audit_log` ocurren en una sola RPC (`patch_ticket_atomic`) — no hay ventana de inconsistencia. |
| AuditLog | Solo se registra cuando cambia el campo `estado`. Contiene: `ticket_id`, `user_id`, `campo`, `valor_anterior`, `valor_nuevo`, `creado_en`. |
| Archivado | Soft-delete: `archivado: true`. No elimina el registro. Los tickets archivados no aparecen en el board pero sí en las métricas históricas. |
