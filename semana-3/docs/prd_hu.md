# Historias de Usuario — MVP (Formato BDD Gherkin Declarativo)

**Versión:** 1.0
**Fecha:** 2026-06-03
**Rol:** Product Owner
**Basado en:** PRD Mini Jira v1.0

---

## HU-01 · Autenticación con control de roles

```gherkin
Feature: Autenticación y control de acceso por rol
  Como miembro del equipo
  Quiero acceder al sistema con mis credenciales
  Para que solo usuarios autorizados gestionen los tickets según su rol

  Scenario: Acceso exitoso como usuario
    Given que existe una cuenta activa con email y contraseña válidos
    When el usuario se autentica con esas credenciales
    Then obtiene acceso a la herramienta con permisos de Usuario

  Scenario: Acceso exitoso como administrador
    Given que existe una cuenta con rol Admin
    When el administrador se autentica
    Then puede gestionar todos los tickets y administrar usuarios

  Scenario: Credenciales inválidas
    Given que un visitante intenta autenticarse
    When las credenciales no corresponden a ninguna cuenta activa
    Then el sistema deniega el acceso sin revelar qué campo es incorrecto

  Scenario: Cuenta desactivada
    Given que un admin ha desactivado una cuenta de usuario
    When ese usuario intenta autenticarse
    Then el sistema deniega el acceso aunque las credenciales sean correctas
```

---

## HU-02 · Ciclo de vida de un ticket

```gherkin
Feature: Creación y gestión de tickets
  Como miembro del equipo
  Quiero crear y actualizar tickets
  Para que el trabajo del equipo esté registrado y trazado

  Scenario: Creación de ticket con campos obligatorios
    Given que un usuario autenticado quiere registrar una tarea
    When crea un ticket con título, estado y prioridad
    Then el ticket queda visible en la vista principal
    And el sistema registra automáticamente el creador, fecha de creación y versión inicial

  Scenario: Edición de ticket propio
    Given que un usuario es el creador de un ticket
    When modifica cualquier campo del ticket
    Then los cambios se persisten y se actualiza la marca de tiempo

  Scenario: Restricción de edición sobre ticket ajeno
    Given que un usuario no es el creador ni el asignado del ticket
    When intenta modificar ese ticket
    Then el sistema rechaza la operación

  Scenario: Conflicto de concurrencia (bloqueo optimista)
    Given que dos usuarios abren el mismo ticket simultáneamente
    When ambos intentan guardar cambios sobre la misma versión
    Then el segundo recibe un error 409 con el nombre del usuario que guardó primero
    And se le indica que debe recargar el ticket antes de volver a editar

  Scenario: Archivado de ticket propio
    Given que un usuario es el creador de un ticket
    When lo archiva
    Then desaparece de la vista principal
    And sigue siendo accesible activando el filtro "Mostrar archivados"
```

---

## HU-03 · Tablero Kanban y transiciones de estado

```gherkin
Feature: Tablero Kanban con transiciones de estado
  Como miembro del equipo
  Quiero visualizar y mover tickets entre estados en un tablero
  Para que el flujo de trabajo del equipo sea visible de un vistazo

  Scenario: Visualización del tablero completo
    Given que hay tickets en distintos estados
    When un usuario accede al tablero Kanban
    Then ve cuatro columnas: "Por hacer", "En progreso", "En revisión" y "Listo"
    And cada ticket aparece en la columna que corresponde a su estado actual

  Scenario: Avance de estado por el asignado
    Given que un usuario tiene un ticket asignado en estado "Por hacer"
    When lo mueve a la columna "En progreso"
    Then el estado del ticket se actualiza y el cambio es visible para todo el equipo

  Scenario: Restricción de movimiento para no asignado
    Given que un usuario no es el asignado ni admin de un ticket
    When intenta mover ese ticket a otra columna
    Then el sistema rechaza el movimiento y el ticket permanece en su columna original

  Scenario: Admin mueve cualquier ticket
    Given que un admin visualiza el tablero
    When mueve cualquier ticket entre columnas
    Then el estado se actualiza independientemente de quién esté asignado
```

---

## Criterio de priorización

Estas tres historias son el núcleo bloqueante del MVP:

- **HU-01** — Sin autenticación no hay acceso ni control de permisos.
- **HU-02** — Sin tickets no hay datos ni producto funcional.
- **HU-03** — Sin el tablero Kanban no hay experiencia de producto.

El resto de funcionalidades (notificaciones, dashboard, filtros avanzados, comentarios) son capas sobre este núcleo y pueden entregarse en iteraciones posteriores dentro de la semana 2-3.
