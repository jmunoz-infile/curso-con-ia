# Edge Cases — MVP (Formato BDD Gherkin Declarativo)

**Versión:** 1.0
**Fecha:** 2026-06-03
**Rol:** Product Owner
**Basado en:** PRD Mini Jira v1.0 · prd_hu.md

---

## EC-01 · Edición concurrente con archivado simultáneo

```gherkin
Feature: Conflicto de concurrencia entre edición y archivado simultáneo
  Como sistema
  Quiero detectar cuando un ticket es archivado mientras otro usuario lo está editando
  Para que no se restaure silenciosamente un ticket que fue intencionalmente archivado

  Background:
    Given que el ticket T-42 existe en estado "En progreso" con version = 5
    And el usuario Ana tiene el ticket T-42 abierto en su editor

  Scenario: El ticket es archivado mientras se edita
    Given que el admin Roberto archiva T-42 mientras Ana lo tiene abierto
    When Ana intenta guardar sus cambios enviando version = 5
    Then el sistema devuelve 409 Conflict
    And el mensaje indica que el ticket fue archivado por Roberto
    And los cambios de Ana no se persisten

  Scenario: El asignado intenta cambiar el estado de un ticket archivado
    Given que el ticket T-42 ha sido archivado
    When el asignado intenta mover T-42 a otra columna del tablero Kanban
    Then el sistema rechaza la operación
    And T-42 no aparece en ninguna columna del tablero

  Scenario: Restauración por admin tras conflicto
    Given que T-42 está archivado con cambios pendientes de Ana sin guardar
    When un admin restaura T-42
    Then el ticket vuelve a su último estado persistido antes del archivado
    And Ana recibe indicación de que debe recargar para ver el estado actual
```

---

## EC-02 · Validación de entradas en límites y campos nulos

```gherkin
Feature: Validación de entradas en la creación y edición de tickets
  Como sistema
  Quiero rechazar entradas inválidas antes de persistirlas
  Para garantizar la integridad de los datos sin depender de la UI para la validación

  Scenario: Título vacío o solo espacios en blanco
    Given que un usuario autenticado intenta crear un ticket
    When envía un título vacío o compuesto únicamente por espacios
    Then el sistema devuelve un error de validación 422
    And el ticket no se crea

  Scenario: Título en el límite exacto permitido (120 caracteres)
    Given que un usuario autenticado intenta crear un ticket
    When envía un título de exactamente 120 caracteres
    Then el ticket se crea correctamente

  Scenario: Título que excede el límite (121 caracteres)
    Given que un usuario autenticado intenta crear un ticket
    When envía un título de 121 caracteres o más
    Then el sistema devuelve un error de validación 422
    And el ticket no se crea

  Scenario: Campo "Asignado a" con ID de usuario inexistente
    Given que un usuario intenta crear un ticket
    When especifica como asignado un ID que no corresponde a ningún usuario activo
    Then el sistema devuelve un error de validación 422
    And el ticket no se crea

  Scenario: Campo "Asignado a" con usuario desactivado
    Given que el admin ha desactivado la cuenta de Carlos
    When alguien intenta asignar un ticket nuevo a Carlos
    Then el sistema rechaza la asignación
    And Carlos no aparece en la lista de usuarios seleccionables
```
