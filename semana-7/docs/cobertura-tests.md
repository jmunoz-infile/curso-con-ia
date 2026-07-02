# Cobertura de Tests — Mini Jira Backend
**Auditor:** Claude Code (auditor de cobertura)  
**Fecha:** 2026-07-01  
**Archivos analizados:**
- `backend/src/__tests__/auth.test.ts`
- `backend/src/__tests__/tickets.test.ts`
- `frontend/docs/backlog.md` (fuente de escenarios Gherkin)

---

## 1. Tabla "Historias vs Estado de Tests"

| Historia | Escenario Gherkin | Estado |
|---|---|---|
| **HU-01 — Autenticación** | Inicio de sesión exitoso como usuario regular | ✅ Cubierto |
| **HU-01 — Autenticación** | Inicio de sesión exitoso como administrador | ⚠️ Test parcial |
| **HU-01 — Autenticación** | Intento de acceso con credenciales inválidas (password incorrecto → mensaje genérico) | ❌ Sin test |
| **HU-01 — Autenticación** | Persistencia de preferencia de tema tras login | ❌ Sin test |
| **HU-01 — Autenticación** | Cierre de sesión con token JWT válido (204 No Content) | ✅ Cubierto |
| **HU-01 — Autenticación** | Cierre de sesión sin header Authorization (401) | ✅ Cubierto |
| **HU-01 — Autenticación** | Cierre de sesión con token malformado / sin prefijo Bearer (401) | ✅ Cubierto |
| **HU-02 — Ciclo de Vida del Ticket** | Creación de un ticket con todos sus campos (201) | ✅ Cubierto |
| **HU-02 — Ciclo de Vida del Ticket** | Avance de un ticket por el flujo de trabajo (PATCH estado) | ✅ Cubierto |
| **HU-02 — Ciclo de Vida del Ticket** | Restricción de edición en tickets ajenos (403/FORBIDDEN) | ⚠️ Test parcial |
| **HU-02 — Ciclo de Vida del Ticket** | Archivado de un ticket propio (PATCH archivado: true) | ❌ Sin test |
| **HU-02 — Ciclo de Vida del Ticket** | Conflicto por edición concurrente — primer intento (409 CONFLICT) | ✅ Cubierto |
| **HU-02 — Ciclo de Vida del Ticket** | Listado de tickets activos (GET /tickets, array con archivado=false) | ✅ Cubierto |
| **HU-02 — Ciclo de Vida del Ticket** | Consulta de ticket individual por ID (GET /tickets/:id) | ✅ Cubierto |
| **HU-03 — Notificaciones por Email** | Notificación al ser asignado a un ticket | ❌ Sin test |
| **HU-03 — Notificaciones por Email** | Notificación por nuevo comentario en ticket asignado | ❌ Sin test |
| **HU-03 — Notificaciones por Email** | Ausencia de notificación en eventos no configurados (cambio de prioridad) | ❌ Sin test |
| **HU-03 — Notificaciones por Email** | El creador no recibe notificación si no es el asignado | ❌ Sin test |
| **EC-01 — Concurrencia Persistente** | Conflicto en el primer intento de guardado (409, datos locales preservados) | ✅ Cubierto |
| **EC-01 — Concurrencia Persistente** | Conflicto en el reintento tras recargar (segundo 409 consecutivo) | ❌ Sin test |
| **EC-01 — Concurrencia Persistente** | Guardado exitoso tras recargar con la versión correcta | ⚠️ Test parcial |
| **EC-02 — Violación de Límites de Datos** | Intento de crear un ticket sin título (campo requerido vacío → 422) | ⚠️ Test parcial |
| **EC-02 — Violación de Límites de Datos** | Título que excede el límite de 200 caracteres (→ 422) | ✅ Cubierto |
| **EC-02 — Violación de Límites de Datos** | Intento de agregar una sexta etiqueta al ticket (→ 422) | ✅ Cubierto |
| **EC-02 — Violación de Límites de Datos** | Intento de publicar un comentario vacío (→ validación) | ❌ Sin test |

### Notas sobre estados parciales

- **HU-01 — Admin login (parcial):** El test de "happy path" de login usa un fixture con `rol: 'admin'` (`fakeUser`), pero el escenario Gherkin requiere verificar específicamente que las opciones de administración estén habilitadas en la respuesta y que pueda ver tickets de otros usuarios. El test solo valida el token y el perfil genérico, no las capacidades diferenciales del rol admin.

- **HU-02 — Restricción edición tickets ajenos (parcial):** El test cubre al `owner` actualizando su propio ticket. No existe ningún test que envíe el token de un usuario distinto al `creado_por` / `asignado_a` del ticket para verificar que el backend devuelve 403 FORBIDDEN.

- **EC-01 — Guardado exitoso tras recargar (parcial):** El happy path de `PATCH` cubre este escenario de forma indirecta (envía `version: 1` con la BD en `version: 1`), pero no lo nombra explícitamente como "guardado exitoso tras un conflicto previo". No hay prueba del flujo completo 409 → recarga → PATCH exitoso.

- **EC-02 — Título vacío (parcial):** El test nombrado "título vacío" en realidad valida un título de 201 caracteres (supera el máximo). El caso real de `titulo: ""` (string vacío) no tiene test dedicado; el comportamiento ante un string vacío enviado explícitamente no está verificado.

---

## 2. Edge Cases sin Cobertura

### EC-HU01-A — Credenciales inválidas (password incorrecto)

**Escenario Gherkin:** "Intento de acceso con credenciales inválidas → mensaje de error genérico sin revelar qué campo es incorrecto."

**Riesgo:** Sin test, el endpoint podría devolver mensajes diferenciados como "usuario no encontrado" vs "contraseña incorrecta", exponiendo información de enumeración de usuarios. Un atacante puede usar esta diferencia para identificar emails válidos registrados en el sistema. Es una vulnerabilidad de seguridad de tipo *user enumeration* que el Gherkin prohíbe explícitamente.

---

### EC-HU01-B — Persistencia de preferencia de tema tras login

**Escenario Gherkin:** "Al iniciar sesión, la interfaz respeta el modo oscuro configurado previamente."

**Riesgo:** El backend devuelve el campo `tema` del usuario en la respuesta de login; sin test, no se garantiza que ese campo esté presente y sea propagado correctamente al frontend. Si el campo se omite o es `null`, el frontend siempre iniciaría en modo claro, forzando a los usuarios a reconfigurar su preferencia en cada sesión.

---

### EC-HU02-A — Archivado de ticket propio (soft-delete)

**Escenario Gherkin:** "Al seleccionar 'Eliminar' en un ticket propio, el ticket desaparece del board pero persiste en BD."

**Riesgo:** El flujo `PATCH /tickets/:id { archivado: true, version }` es un caso de uso completamente diferente al de actualizar campos de negocio. Sin test, no se verifica: (a) que el ticket deje de aparecer en `GET /tickets` una vez archivado, (b) que solo el `creado_por` o un admin puedan archivarlo, ni (c) que el campo `archivado_en` se registre correctamente. Un bug aquí podría resultar en borrado accidental por usuarios no autorizados o en que los tickets archivados sigan visibles en el board.

---

### EC-HU02-B — Restricción de edición en tickets ajenos

**Escenario Gherkin:** "El sistema rechaza la acción cuando un usuario intenta editar el título o descripción de un ticket de otro miembro."

**Riesgo:** El test existente de PATCH solo verifica el camino del owner autorizado. Sin una prueba con token de usuario diferente al `creado_por` y `asignado_a`, la lógica de autorización del backend puede nunca haber sido ejercida. Si esta guarda falla, cualquier usuario autenticado puede sobrescribir datos de otros, violando la regla de negocio central de permisos del sistema.

---

### EC-HU03-ABCD — Toda la historia HU-03: Notificaciones por Email

**Escenarios Gherkin:** Los 4 escenarios de notificación por email no tienen ningún test.

**Riesgo:** La HU-03 no tiene ninguna cobertura. Los riesgos específicos por escenario son:
- **Asignación:** Un admin podría asignar tickets sin que el asignado reciba aviso, frustrando el objetivo de colaboración.
- **Comentarios:** El asignado no se entera de discusiones en sus tickets sin revisar activamente el board.
- **Supresión de eventos no configurados:** Sin test negativo, un cambio de código podría activar accidentalmente emails en eventos no previstos (spam para el equipo).
- **Exclusión del creador:** Sin test, el creador podría recibir emails duplicados junto con el asignado, generando ruido.

---

### EC-01B — Conflicto de concurrencia en el segundo intento (reintento fallido)

**Escenario Gherkin:** "Tras recargar con version: 6, un tercer usuario guarda (version en DB es 7); el sistema muestra el aviso nuevamente sin pérdida silenciosa de datos."

**Riesgo:** El test de 409 cubre solo el primer conflicto con la versión original. El escenario de reintento repetido depende de que el frontend maneje correctamente la versión actualizada tras recargar. Sin un test de flujo de doble conflicto, no se garantiza que el backend responda correctamente con un nuevo 409 cuando la versión del reintento también está desactualizada.

---

### EC-02D — Comentario vacío

**Escenario Gherkin:** "Al intentar publicar un comentario vacío, el sistema no lo registra y muestra mensaje de error."

**Riesgo:** No existe ningún endpoint de comentarios bajo prueba. Sin cobertura del endpoint `POST /tickets/:id/comentarios`, no se verifica: (a) la validación de `cuerpo` requerido, (b) el límite de 2000 caracteres, ni (c) que no se dispare una notificación de email al asignado cuando el comentario es rechazado. Este último punto tiene un efecto colateral directo sobre la HU-03.

---

### EC-02A — Título explícitamente vacío (string vacío)

**Escenario Gherkin:** "Al dejar el campo Título vacío e intentar guardar, el sistema no crea el ticket."

**Riesgo:** El test nombrado "título vacío" en `tickets.test.ts` en realidad envía un título de 201 caracteres, no un string vacío. El caso `titulo: ""` no está cubierto. Dependiendo de la implementación del schema de validación (Zod), `min(1)` y `length > 200` son reglas separadas; ambas deben verificarse de forma independiente para garantizar que ninguna pueda colarse.

---

## 3. Deuda Técnica de Testing (Top 3)

### #1 — Restricción de Edición en Tickets Ajenos [IMPACTO CRITICO]

**Historia:** HU-02 — Ciclo de Vida del Ticket  
**Endpoint afectado:** `PATCH /api/v1/tickets/:id`  
**Estado actual:** ⚠️ Test parcial (solo camino del owner)

**Justificación:** Esta es la regla de autorización más crítica del sistema. La matriz de permisos define que un `user` solo puede editar sus propios tickets; si esta barrera falla, cualquier usuario autenticado puede modificar datos de cualquier otro, comprometiendo la integridad de todos los registros del board. El impacto es de seguridad y confianza: los usuarios dejarían de fiarse del historial de cambios de sus tickets. Dado que el test del happy path ya existe (PATCH exitoso del owner), agregar el caso negativo (usuario ajeno → 403) requiere un esfuerzo mínimo con máximo retorno de seguridad.

---

### #2 — Archivado de Ticket Propio (Soft-Delete) [IMPACTO ALTO]

**Historia:** HU-02 — Ciclo de Vida del Ticket  
**Endpoint afectado:** `PATCH /api/v1/tickets/:id` con `{ archivado: true, version }`  
**Estado actual:** ❌ Sin test

**Justificación:** El archivado es la única operación destructiva del sistema (soft-delete). Sin test, tres riesgos críticos quedan sin verificar: (1) que usuarios no propietarios no puedan archivar tickets ajenos, (2) que los tickets archivados dejen de aparecer en `GET /tickets` (violación del requisito del board), y (3) que `archivado_en` se registre correctamente para el historial. Un fallo en el punto (2) haría que tickets "eliminados" permanezcan visibles en el board, confundiendo al equipo. Un fallo en el punto (1) permitiría a cualquier usuario eliminar el trabajo de sus compañeros.

---

### #3 — Credenciales Inválidas con Mensaje Genérico [IMPACTO ALTO — SEGURIDAD]

**Historia:** HU-01 — Autenticación  
**Endpoint afectado:** `POST /api/v1/auth/login`  
**Estado actual:** ❌ Sin test

**Justificación:** El requisito explícito del Gherkin es que el sistema no revele qué campo (email o password) es incorrecto, para prevenir enumeración de usuarios. Sin un test que verifique que `email@valido.com` con password erróneo devuelve exactamente el mismo código de error y mensaje que `email@invalido.com` con cualquier password, esta garantía es solo intencional y no verificada. Un cambio futuro en el handler (por ejemplo, para mejorar la experiencia de depuración) podría romper este comportamiento de seguridad sin que ningún test lo detecte. La información de enumeración de usuarios es uno de los vectores más comunes de ataques de fuerza bruta dirigida y brecha de privacidad.
