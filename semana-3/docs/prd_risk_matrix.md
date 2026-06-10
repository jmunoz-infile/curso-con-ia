# 5 Edge Cases Críticos — Matriz de Riesgo MVP

**Versión:** 1.0
**Fecha:** 2026-06-03
**Rol:** QA Lead Senior
**Basado en:** PRD Mini Jira v1.0 · prd_hu.md · prd_edge_cases.md · prd_test_plan.md

---

## Matriz de Priorización

**Fórmula:** `Risk Score = Probabilidad (1–5) × Impacto (1–5)`

| ID | Edge Case | Probabilidad | Impacto | Risk Score | Prioridad |
|---|---|:---:|:---:|:---:|:---:|
| EC-03 | Token refresh con requests paralelos (race condition) | 4 | 4 | **16** | P0 |
| EC-04 | Bloqueo optimista bypasseado por campo `version` ausente | 3 | 5 | **15** | P0 |
| EC-07 | XSS / Markdown injection en descripción o comentario | 3 | 4 | **12** | P1 |
| EC-06 | Agotamiento del connection pool de PostgreSQL | 2 | 5 | **10** | P1 |
| EC-05 | Fallo de red durante drag & drop (estado inconsistente) | 3 | 3 | **9** | P2 |

---

## EC-03 · Token refresh con requests paralelos (Race Condition)

**Por qué rompe el MVP:** React ejecuta múltiples llamadas API en paralelo (carga del tablero, filtros, usuario). Si el access token expira, todos los requests lanzan un 401 simultáneo. Sin coordinación, el cliente intenta refrescar N veces — el segundo intento invalida el refresh token del primero y fuerza un logout inesperado del usuario.

```gherkin
Feature: Gestión de sesión con requests concurrentes
  Como sistema de autenticación
  Quiero coordinar un único refresh de token ante múltiples 401 simultáneos
  Para que el usuario no sea expulsado de la sesión por una condición de carrera

  Scenario: Múltiples requests 401 simultáneos con un solo refresh
    Given que el access token del usuario ha expirado
    And el cliente lanza 3 requests API en paralelo
    When los 3 requests reciben 401 al mismo tiempo
    Then el cliente ejecuta exactamente un intento de refresh
    And los 3 requests originales se reintentan con el nuevo token
    And el usuario no es redirigido al login

  Scenario: Refresh token ya consumido por intento previo
    Given que dos tabs del navegador tienen la sesión abierta
    When la tab A refresca el token y lo rota
    And la tab B intenta refrescar con el token anterior (ya invalidado)
    Then la tab B recibe 401 definitivo
    And se redirige al login mostrando "Tu sesión fue iniciada en otro lugar"
```

---

## EC-04 · Bloqueo optimista bypasseado por `version` ausente

**Por qué rompe el MVP:** El PRD define el campo `version` como control de concurrencia obligatorio. Si el backend no valida su presencia explícita y acepta un PATCH sin él, cualquier cliente buggy o llamada directa a la API sobrescribe silenciosamente los cambios de otro usuario sin disparar el 409.

```gherkin
Feature: Validación obligatoria del campo version en escrituras
  Como sistema
  Quiero rechazar cualquier escritura que no incluya el campo version
  Para que el control de concurrencia no pueda ser bypasseado por omisión

  Scenario: PATCH sin campo version
    Given que existe el ticket T-10 con version = 3
    When un cliente envía PATCH /tickets/10 sin incluir el campo version
    Then el sistema devuelve 422
    And el ticket no es modificado

  Scenario: PATCH con version null explícito
    Given que existe el ticket T-10 con version = 3
    When un cliente envía PATCH /tickets/10 con version = null
    Then el sistema devuelve 422
    And el ticket no es modificado

  Scenario: PATCH con version negativa o cero
    Given que existe el ticket T-10 con version = 3
    When un cliente envía PATCH /tickets/10 con version = 0
    Then el sistema devuelve 422
    And el ticket no es modificado
```

---

## EC-07 · XSS / Markdown injection en descripción o comentario

**Por qué rompe el MVP:** El PRD habilita Markdown en descripción de tickets y comentarios. Sin sanitización del HTML renderizado, un actor interno puede inyectar `<script>` o `javascript:` href, comprometiendo las sesiones de los 10 usuarios del equipo. Escala pequeña, pero impacto total en un equipo interno donde todos confían en el contenido.

```gherkin
Feature: Sanitización de contenido Markdown renderizado
  Como sistema
  Quiero neutralizar etiquetas HTML ejecutables en el contenido de usuario
  Para que el renderizado de Markdown no sea un vector de XSS

  Scenario: Script tag en descripción de ticket
    Given que un usuario crea un ticket
    When incluye <script>document.cookie</script> en la descripción
    Then el sistema persiste el texto como literal escapado
    And el navegador no ejecuta ningún script al renderizar el ticket

  Scenario: Enlace javascript: en un comentario
    Given que un usuario escribe un comentario con Markdown
    When incluye [click aquí](javascript:alert(1))
    Then el enlace renderizado no tiene href ejecutable
    And al hacer clic no se ejecuta código

  Scenario: HTML embebido en comentario
    Given que un usuario escribe un comentario
    When incluye <img src=x onerror=alert(1)>
    Then la imagen no se renderiza como etiqueta HTML
    And el onerror no se dispara
```

---

## EC-06 · Agotamiento del connection pool de PostgreSQL

**Por qué rompe el MVP:** El PRD especifica 10 usuarios concurrentes. Prisma configura por defecto un pool de 10 conexiones. Si varias queries pesadas (filtros combinados + dashboard) coinciden, el pool se agota y las siguientes peticiones cuelgan o reciben 500, afectando a toda la aplicación.

```gherkin
Feature: Degradación controlada ante saturación del connection pool
  Como sistema
  Quiero gestionar el agotamiento del pool de conexiones sin caída total
  Para que los usuarios reciban un error claro en lugar de un timeout silencioso

  Scenario: Pool saturado con queries simultáneas
    Given que 10 usuarios ejecutan consultas pesadas de filtros en paralelo
    When el pool de conexiones está al 100 % de capacidad
    And llega un request adicional
    Then el sistema devuelve 503 con mensaje "Servicio temporalmente saturado"
    And los requests en curso no son interrumpidos

  Scenario: Recuperación tras saturación
    Given que el pool estuvo saturado y los requests en cola esperaron
    When las queries activas finalizan y liberan conexiones
    Then los requests en cola se procesan en orden de llegada
    And no se pierden datos de ninguna operación de escritura pendiente
```

---

## EC-05 · Fallo de red durante drag & drop

**Por qué rompe el MVP:** El tablero Kanban con dnd-kit actualiza la UI de forma optimista (la card se mueve visualmente antes de confirmar el API). Si la llamada a PATCH falla por timeout o pérdida de red, el usuario ve el ticket en la columna incorrecta hasta recargar, sin ningún aviso.

```gherkin
Feature: Manejo de fallo de red en transiciones de estado por drag & drop
  Como sistema
  Quiero revertir el estado visual del tablero cuando falla la llamada al API
  Para que el tablero siempre refleje el estado real persistido en base de datos

  Scenario: Timeout en PATCH de estado tras drag & drop
    Given que un usuario arrastra un ticket de "Por hacer" a "En progreso"
    When la llamada PATCH /tickets/:id excede el timeout configurado
    Then el ticket vuelve visualmente a la columna "Por hacer"
    And se muestra un toast: "No se pudo mover el ticket. Comprueba tu conexión."
    And el estado en base de datos permanece como "Por hacer"

  Scenario: Error 500 en PATCH de estado
    Given que un usuario arrastra un ticket entre columnas
    When el servidor devuelve 500
    Then el ticket revierte a su columna original en la UI
    And el error es reportado sin exponer detalles internos al usuario

  Scenario: Reconexión y reintento manual
    Given que el ticket se encuentra en estado inconsistente en la UI
    When el usuario recarga la página
    Then el tablero muestra el estado real persistido en base de datos
```

---

## Resumen ejecutivo para el equipo

| Acción inmediata | Edge Case | Responsable sugerido |
|---|---|---|
| Implementar mutex/queue para refresh de token en el cliente | EC-03 | Frontend |
| Zod: hacer `version` campo requerido y positivo en schema de PATCH | EC-04 | Backend |
| Añadir `rehype-sanitize` al pipeline de renderizado Markdown | EC-07 | Frontend |
| Configurar `connection_limit` en Prisma + timeout de query | EC-06 | Backend/Infra |
| Rollback optimista en dnd-kit + toast de error en fallo de red | EC-05 | Frontend |
