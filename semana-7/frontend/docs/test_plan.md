# Edge Cases Críticos — Análisis de Riesgo MVP Mini Jira
**Rol:** Arquitecto de Calidad / QA Lead Senior  
**Versión:** 1.0 | Fecha: 2026-06-14  
**Base:** `specs.md` §3, §6, §8, §9 · `prd_hu.md` EC-01, EC-02

---

## Metodología de Priorización

Cada edge case se evalúa en dos dimensiones independientes:

| Dimensión | Escala | Criterio |
|---|---|---|
| **Probabilidad** | 1–5 | ¿Con qué frecuencia puede ocurrir en producción real con 10 usuarios? |
| **Impacto** | 1–5 | ¿Qué daño causa al negocio/datos si ocurre sin mitigación? |

```
Riesgo Neto = Probabilidad × Impacto

  25 ──── ZONA CRÍTICA (detener release)
  15 ──── ZONA ALTA    (fix antes de go-live)
   8 ──── ZONA MEDIA   (fix en siguiente iteración)
   1 ──── ZONA BAJA    (monitorear)
```

---

## Matriz de Priorización de Riesgo

| # | Edge Case | Categoría | P (1–5) | I (1–5) | **Riesgo** | Zona |
|---|---|---|:---:|:---:|:---:|---|
| EC-03 | JWT expirado durante edición activa | Autenticación / Red | 4 | 5 | **20** | 🔴 CRÍTICA |
| EC-04 | TOCTOU en bloqueo optimista (atomicidad) | Concurrencia extrema | 3 | 5 | **15** | 🔴 ALTA |
| EC-05 | Timeout SMTP bloquea el hilo de Node.js | Falla de red / Email | 4 | 4 | **16** | 🔴 CRÍTICA |
| EC-06 | Race condition archivado + cambio de estado | Concurrencia extrema | 2 | 5 | **10** | 🟠 ALTA |
| EC-07 | Payload JSON malicioso en etiquetas / comentario | Entrada nula / Inyección | 3 | 4 | **12** | 🟠 ALTA |

---

## Detalle de Cada Edge Case

---

### EC-03 🔴 — JWT Expirado Durante Edición Activa

**Riesgo:** 20 / 25 — ZONA CRÍTICA

**Descripción:**  
El token JWT tiene expiración de 8 horas (§9 Backend). Un usuario abre un ticket a las 09:00, trabaja con pausas, y a las 17:01 intenta guardar. El token expiró. El frontend no detecta esto hasta que el servidor responde `HTTP 401`. El usuario pierde todos sus cambios no guardados porque la aplicación lo redirige al login.

**Desglose de riesgo:**
- **Probabilidad: 4/5** — Con una jornada laboral típica de 8h+, el escenario es cotidiano. Un ticket complejo puede tomar horas de redacción.
- **Impacto: 5/5** — Pérdida total de datos no guardados + UX catastrófica = abandono de la herramienta.

**Origen en el PRD:** §9 — `JWT con expiración de 8h` mencionado sin estrategia de renovación.

```gherkin
Feature: Manejo de sesión expirada durante edición activa

  Scenario: JWT expira mientras el usuario redacta cambios en un ticket
    Given que el usuario lleva 8 horas y 1 minuto con la sesión activa
    And ha estado redactando cambios en un ticket sin guardar
    When intenta guardar el ticket
    Then el sistema detecta la sesión expirada antes de procesar la petición
    And conserva el borrador de cambios en el almacenamiento local del navegador
    And redirige al usuario al login con el mensaje "Tu sesión expiró. Tus cambios fueron guardados localmente"
    And tras iniciar sesión nuevamente, el borrador se restaura automáticamente en el formulario

  Scenario: JWT expira mientras el usuario navega sin editar
    Given que el usuario lleva más de 8 horas con la pestaña abierta sin actividad
    When intenta navegar a otra sección de la herramienta
    Then el sistema lo redirige al login
    And no se pierde ningún dato dado que no había cambios pendientes
```

**Mitigación recomendada:**
- Implementar **silent token refresh** con refresh tokens (15min de acceso, 7 días de refresh).
- Alternativa mínima para v1: guardar el borrador en `localStorage` antes de cualquier `PUT/POST` con 401.
- Interceptor de Axios/fetch que detecte `401` y persista el draft antes de redirigir.

---

### EC-04 🔴 — TOCTOU en Bloqueo Optimista (Falta de Atomicidad)

**Riesgo:** 15 / 25 — ZONA ALTA

**Descripción:**  
El PRD define el mecanismo de bloqueo optimista (§6), pero **no especifica que la verificación y el update deben ocurrir en una sola transacción atómica**. Si el backend implementa esto en dos queries separadas (`SELECT version` → `UPDATE`), existe una ventana de tiempo (TOCTOU: Time-Of-Check-Time-Of-Use) donde dos requests simultáneos podrían pasar la verificación de `version` al mismo tiempo y ambos escribir, causando last-write-wins silencioso — el problema exacto que el bloqueo optimista debía resolver.

**Desglose de riesgo:**
- **Probabilidad: 3/5** — Requiere dos requests casi simultáneos. Con 10 usuarios en un ticket "hot" es probable en sprints de cierre.
- **Impacto: 5/5** — Pérdida silenciosa de datos. No hay aviso al usuario. El dato de uno sobrescribe al otro sin detección.

**Origen en el PRD:** §6 — El mecanismo está documentado pero no especifica atomicidad de la transacción.

```gherkin
Feature: Atomicidad del bloqueo optimista en la base de datos

  Scenario: Dos requests con el mismo version llegan en el mismo instante
    Given que dos usuarios distintos tienen "TICKET-42" con version: 5
    When ambos envían sus cambios en el mismo milisegundo al servidor
    Then solo uno de los dos requests debe resultar en HTTP 200
    And el otro debe recibir HTTP 409 sin excepción
    And la base de datos contiene exactamente una versión de los datos (version: 6)
    And no existe ningún escenario donde ambos requests retornen HTTP 200

  Scenario: Verificación y actualización en transacción única
    Given que el servidor recibe un PUT con version: 5
    When ejecuta la lógica de actualización
    Then la verificación del campo version y el UPDATE ocurren en una única transacción de base de datos
    And no existe ventana de tiempo entre la lectura y la escritura
```

**Mitigación recomendada:**
- Usar un único `UPDATE ... WHERE id = $1 AND version = $2 RETURNING *` en PostgreSQL.
- Si retorna 0 filas → `version` cambió → responder HTTP 409.
- **Nunca** hacer `SELECT` seguido de `UPDATE` en queries separadas. En Prisma: usar `$executeRaw` o una transacción explícita.

---

### EC-05 🔴 — Timeout SMTP Bloquea el Event Loop de Node.js

**Riesgo:** 16 / 25 — ZONA CRÍTICA

**Descripción:**  
Nodemailer (§9) abre una conexión TCP al servidor SMTP para cada email. Si el servidor SMTP está caído o la red corporativa tiene latencia alta, la operación puede tardar 30–60 segundos en timeout por defecto. En Node.js con Express, si el envío de email está en el mismo flujo síncrono de la respuesta HTTP (sin cola), **la API entera queda bloqueada** durante ese tiempo para todas las peticiones. Con 10 usuarios haciendo asignaciones simultáneas durante un sprint planning, el servidor puede aparentar estar caído.

**Desglose de riesgo:**
- **Probabilidad: 4/5** — Los servidores SMTP corporativos son poco confiables. Rate limiting de SendGrid en capa gratuita también puede causar bloqueos.
- **Impacto: 4/5** — El sistema parece caído para todos los usuarios. Las asignaciones pueden quedar a medio guardar si el timeout ocurre en el medio de la operación.

**Origen en el PRD:** §8 — `Nodemailer + SMTP propio` sin mención de manejo asíncrono ni circuit breaker.

```gherkin
Feature: Resiliencia del sistema ante fallos del servicio de email

  Scenario: El servidor SMTP no responde al enviar notificación de asignación
    Given que un admin asigna un ticket a un usuario
    And el servidor SMTP no está disponible en ese momento
    When el sistema intenta enviar la notificación por email
    Then la asignación del ticket se persiste correctamente en la base de datos
    And el sistema responde HTTP 200 al admin sin esperar la confirmación del email
    And el envío del email se reintenta de forma asíncrona en segundo plano
    And si el reintento también falla, el fallo queda registrado en el sistema de logs

  Scenario: El servicio SMTP tarda más de 5 segundos en responder
    Given que el servidor SMTP tiene alta latencia
    When el sistema intenta enviar un email de notificación
    Then la respuesta HTTP al usuario no se ve bloqueada por la espera del email
    And la operación de email se ejecuta de forma no bloqueante
```

**Mitigación recomendada:**
- **Desacoplar** el envío de email del flujo HTTP: guardar el email pendiente en una cola en memoria (o tabla `email_queue` en PostgreSQL) y procesarla con un worker asíncrono.
- Configurar timeout explícito en Nodemailer: `connectionTimeout: 5000, greetingTimeout: 5000`.
- Implementar **circuit breaker** simple: si el SMTP falla 3 veces seguidas, no intentar más por 5 minutos y registrar el fallo.

---

### EC-06 🟠 — Race Condition: Archivado + Cambio de Estado Simultáneo

**Riesgo:** 10 / 25 — ZONA ALTA

**Descripción:**  
Un usuario mueve un ticket a `Listo` mientras un admin lo archiva simultáneamente. Ambas operaciones envían el `version` correcto. La primera en llegar pasa, la segunda recibe 409. El problema: **el estado final del ticket puede ser inconsistente con las métricas del dashboard**. Si el ticket se archivó pero nunca completó la transición a `Listo`, no será contabilizado en el dashboard de métricas del mes (§7), aunque el trabajo esté terminado. El PRD especifica que solo los tickets que transitaron a `Listo` dentro del mes se contabilizan.

**Desglose de riesgo:**
- **Probabilidad: 2/5** — Requiere acción simultánea del admin y del usuario asignado. Poco frecuente pero realista en revisiones de fin de sprint.
- **Impacto: 5/5** — Dato incorrecto en el dashboard de métricas que el management consulta mensualmente. Daño silencioso e invisible.

**Origen en el PRD:** §5 (ciclo de vida) + §7 (definición de ticket cerrado para métricas).

```gherkin
Feature: Consistencia entre estado de ticket y métricas del dashboard

  Scenario: Archivado simultáneo a cambio de estado "Listo"
    Given que "TICKET-77" está en estado "Review" con version: 9
    And el usuario asignado intenta cambiar su estado a "Listo"
    And un admin intenta archivar el ticket en el mismo instante
    When ambas operaciones se procesan en el servidor
    Then solo una operación tiene éxito y la otra recibe HTTP 409
    And si el archivado ocurre antes que el cambio a "Listo":
      And el ticket queda archivado en estado "Review"
      And el ticket NO se contabiliza en el dashboard del mes actual
      And el usuario recibe el 409 con instrucción de recargar
    And si el cambio a "Listo" ocurre antes que el archivado:
      And el ticket queda en estado "Listo" y luego puede ser archivado
      And el ticket SÍ se contabiliza en el dashboard del mes actual

  Scenario: Verificación de integridad en métricas tras archivado
    Given que el dashboard muestra N tickets cerrados en el mes
    When se archivan tickets que aún estaban en estados distintos de "Listo"
    Then el contador del dashboard permanece en N sin alterarse
    And solo los tickets que transitaron a "Listo" en el mes se cuentan
```

**Mitigación recomendada:**
- Al archivar, registrar el `estado_al_archivar` en un campo adicional.
- Las métricas del dashboard deben basarse en una tabla de **historial de transiciones** (`ticket_transitions`), no en el estado actual del ticket.
- Alternativa mínima para v1: registrar `timestamp_listo_en` cuando el ticket transiciona a `listo`, independientemente del estado de archivado posterior.

---

### EC-07 🟠 — Payload Malicioso en Campos de Texto Libre

**Riesgo:** 12 / 25 — ZONA ALTA

**Descripción:**  
Los campos `etiquetas` (array de strings, texto libre, §3.1) y `cuerpo` del comentario (texto libre, máx. 2000 chars, §3.2) no tienen restricciones de contenido más allá del tamaño. Un usuario puede inyectar: (1) **XSS stored**: `<script>document.cookie='stolen'</script>` como etiqueta o comentario — si el frontend renderiza sin sanitizar, afecta a todos los usuarios que vean ese ticket. (2) **Payload de gran tamaño vía API directa**: body de 10MB en el campo descripción bypasseando el frontend. (3) **Caracteres especiales en etiquetas** que rompan queries o la serialización JSON del array.

**Desglose de riesgo:**
- **Probabilidad: 3/5** — Equipo interno de 10 personas reduce el riesgo de intrusos, pero un desarrollador o usuario técnico puede hacerlo accidentalmente o con intención.
- **Impacto: 4/5** — XSS stored afecta a todos los usuarios simultáneamente. Un payload de 10MB puede saturar el servidor o la BD.

**Origen en el PRD:** §3.1 — `etiquetas: string[] (máx. 5, texto libre)` sin restricción de contenido.

```gherkin
Feature: Sanitización y validación de entradas de texto libre

  Scenario: Intento de XSS en campo de etiqueta
    Given que un usuario intenta crear una etiqueta con contenido "<script>alert(1)</script>"
    When el sistema procesa la etiqueta
    Then el contenido script es neutralizado antes de almacenarse
    And cuando otro usuario ve el ticket, no se ejecuta ningún script en su navegador
    And la etiqueta se muestra como texto plano o es rechazada con error de validación

  Scenario: Payload de tamaño excesivo enviado directamente a la API
    Given que un cliente envía un POST /api/tickets con un campo "descripcion" de 5MB
    When el servidor recibe la petición
    Then la petición es rechazada antes de procesarse con HTTP 413 (Payload Too Large)
    And no se realiza ninguna escritura en la base de datos
    And el servidor no experimenta degradación de rendimiento para otros usuarios

  Scenario: Caracteres especiales en etiquetas que afecten serialización
    Given que un usuario intenta guardar una etiqueta con el valor '"; DROP TABLE tickets;--'
    When el sistema persiste el ticket
    Then el valor se almacena de forma escapada y sin ejecutar ninguna operación en BD
    And la etiqueta se recupera y muestra con su valor literal exacto
```

**Mitigación recomendada:**
- **Frontend:** Sanitizar con DOMPurify antes de renderizar cualquier contenido generado por usuario.
- **Backend:** Configurar `express.json({ limit: '100kb' })` para rechazar payloads grandes.
- Usar Prisma con queries parametrizadas (ya protege contra SQL injection por defecto, pero verificar campos JSON/array).
- Definir longitud máxima de etiqueta individual (ej: 50 chars) — actualmente no definida en §3.1.

---

## Resumen Visual de Riesgo

```
IMPACTO
  5 │         EC-04      EC-03  EC-06
    │                EC-05
  4 │                         EC-07
    │
  3 │
    │
  2 │
    │
  1 │
    └────────────────────────────────
      1        2      3      4      5
                              PROBABILIDAD

🔴 Zona Crítica (≥15): EC-03, EC-04, EC-05
🟠 Zona Alta    (8–14): EC-06, EC-07
```

---

## Plan de Acción Inmediato (antes del go-live)

| Prioridad | Edge Case | Acción mínima v1 | Responsable sugerido |
|---|---|---|---|
| 1️⃣ | EC-05 — SMTP bloqueante | Desacoplar email del hilo HTTP con `process.nextTick` o `setImmediate` | Backend (Marcos) |
| 2️⃣ | EC-04 — TOCTOU atómico | Reescribir UPDATE como query atómica `WHERE version = $version` | Backend (Marcos) |
| 3️⃣ | EC-03 — JWT expirado | `localStorage` draft + interceptor de 401 en el cliente | Frontend (Sofía) |
| 4️⃣ | EC-07 — XSS / payload | DOMPurify en render + `express.json limit` + max chars por etiqueta | Full-stack |
| 5️⃣ | EC-06 — Métricas corruptas | Registrar `timestamp_listo_en` en la primera transición a `listo` | Backend (Marcos) |

> ⚠️ **EC-05 y EC-04 son los únicos que pueden romper el MVP de forma invisible y silenciosa.**  
> El resto degradan la experiencia pero son detectables. Priorizar en semana 1 de desarrollo.
