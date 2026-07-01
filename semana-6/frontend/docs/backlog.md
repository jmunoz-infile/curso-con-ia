# Historias de Usuario — Mini Jira MVP
**Rol:** Product Owner  
**Formato:** BDD Gherkin Declarativo  
**Versión:** 1.0 | Fecha: 2026-06-14

> **Criterio de priorización:** Las 3 historias seleccionadas representan el flujo de valor mínimo completo:  
> sin autenticación no hay acceso, sin tickets no hay herramienta, sin notificaciones no hay colaboración real.

---

## HU-01 — Autenticación de Usuario

**Como** miembro del equipo  
**Quiero** iniciar sesión con mi email y contraseña  
**Para** acceder de forma segura a la herramienta según mi rol

---

```gherkin
Feature: Autenticación de usuario
  Como miembro del equipo
  Quiero poder iniciar y cerrar sesión de forma segura
  Para que solo personas autorizadas accedan a la información del equipo

  Background:
    Given que el sistema tiene usuarios registrados con roles "admin" y "user"

  Scenario: Inicio de sesión exitoso como usuario regular
    Given que soy un miembro del equipo con una cuenta activa
    When ingreso mis credenciales válidas
    Then accedo al board principal con mis tickets visibles
    And mi sesión permanece activa durante 8 horas

  Scenario: Inicio de sesión exitoso como administrador
    Given que soy un administrador con una cuenta activa
    When ingreso mis credenciales válidas
    Then accedo al board con opciones de administración habilitadas
    And puedo ver y modificar tickets de cualquier miembro del equipo

  Scenario: Intento de acceso con credenciales inválidas
    Given que intento acceder con un email o contraseña incorrectos
    When el sistema valida mis credenciales
    Then recibo un mensaje de error genérico sin revelar cuál campo es incorrecto
    And permanezco en la pantalla de login

  Scenario: Persistencia de preferencia de tema
    Given que tengo configurado el modo oscuro en mi perfil
    When inicio sesión exitosamente
    Then la interfaz se muestra directamente en modo oscuro
    And no necesito activarlo manualmente en cada sesión
```

---

## HU-02 — Gestión del Ciclo de Vida de un Ticket

**Como** miembro del equipo  
**Quiero** crear y avanzar tickets por los estados del flujo de trabajo  
**Para** que todo el equipo tenga visibilidad del progreso real del trabajo

---

```gherkin
Feature: Gestión del ciclo de vida de un ticket
  Como miembro del equipo
  Quiero crear, editar y avanzar tickets en el board
  Para que el equipo tenga visibilidad clara del estado del trabajo

  Background:
    Given que estoy autenticado en el sistema
    And el board muestra las columnas "Por Hacer", "En Progreso", "Review" y "Listo"

  Scenario: Creación de un ticket con todos sus campos
    Given que necesito registrar una nueva tarea
    When creo un ticket con título, descripción, prioridad y fecha de vencimiento
    Then el ticket aparece en la columna "Por Hacer" del board
    And es visible para todos los miembros del equipo

  Scenario: Avance de un ticket por el flujo de trabajo
    Given que tengo un ticket en estado "Por Hacer"
    When cambio su estado a "En Progreso"
    Then el ticket se mueve a la columna correspondiente en el board
    And el cambio es visible de forma inmediata para todos los usuarios

  Scenario: Restricción de edición en tickets ajenos
    Given que existe un ticket creado por otro miembro del equipo
    When intento editar su título o descripción
    Then el sistema rechaza la acción
    And veo un mensaje indicando que solo puedo editar mis propios tickets

  Scenario: Archivado de un ticket propio
    Given que tengo un ticket que ya no es relevante
    When selecciono la opción "Eliminar" en mi ticket
    Then el ticket desaparece del board principal
    And el ticket sigue existiendo en la base de datos para fines históricos
    And no puede ser archivado de forma permanente en la versión 1

  Scenario: Conflicto por edición concurrente
    Given que estoy editando un ticket abierto
    When otro usuario guarda cambios en ese mismo ticket antes que yo
    Then el sistema me notifica que el ticket fue modificado mientras trabajaba
    And me indica que debo recargar la página para ver los cambios antes de guardar
```

---

## HU-03 — Notificación por Email al ser Asignado a un Ticket

**Como** miembro del equipo  
**Quiero** recibir un email cuando me asignen un ticket  
**Para** enterarme de nuevas responsabilidades sin tener que revisar la herramienta constantemente

---

```gherkin
Feature: Notificaciones por email por asignación y comentarios
  Como miembro del equipo
  Quiero recibir emails automáticos ante eventos relevantes en mis tickets
  Para mantenerme informado sin depender de revisar activamente el board

  Background:
    Given que el sistema tiene configurado un servicio de envío de emails
    And todos los usuarios tienen un email corporativo registrado

  Scenario: Notificación al ser asignado a un ticket
    Given que un administrador asigna un ticket a un miembro del equipo
    When la asignación se confirma en el sistema
    Then el miembro asignado recibe un email con el título del ticket
    And el email incluye un enlace directo al ticket
    And el email se envía en un tiempo razonable tras la asignación

  Scenario: Notificación por nuevo comentario en ticket asignado
    Given que soy el responsable asignado de un ticket
    When cualquier miembro del equipo agrega un comentario en ese ticket
    Then recibo un email con el contenido del comentario
    And el email indica quién realizó el comentario
    And no recibo notificación por mis propios comentarios en mi ticket

  Scenario: Ausencia de notificación en eventos no configurados para v1
    Given que un administrador cambia la prioridad de un ticket que me está asignado
    When el cambio se guarda exitosamente
    Then no recibo ningún email por ese evento
    And el cambio es visible al consultar el ticket en el board

  Scenario: El creador del ticket no recibe notificación si no es el asignado
    Given que creé un ticket y lo asigné a otro miembro del equipo
    When alguien comenta en ese ticket
    Then solo el miembro asignado recibe la notificación por email
    And yo como creador no recibo email por ese comentario
```

---

## Resumen de Cobertura MVP

| Historia | Riesgo si falta | Dependencias |
|---|---|---|
| HU-01 Autenticación | 🔴 Crítico — sin login no hay acceso | Ninguna |
| HU-02 Ciclo de Vida del Ticket | 🔴 Crítico — es el core del producto | HU-01 |
| HU-03 Notificaciones por Email | 🟠 Alto — sin ella la herramienta no genera adopción | HU-01, HU-02 |

> **Nota PO:** La HU-03 podría diferirse si el plazo de 3 semanas se ve comprometido,  
> pero su ausencia reduce significativamente la adopción del equipo al requerir revisión activa del board.

---

## Edge Cases — Escenarios de Fallo

> **Metodología de deducción:** Los 2 edge cases fueron derivados de las decisiones técnicas explícitas del PRD:  
> (1) el campo `version` para concurrencia optimista (§6) y (2) las restricciones de datos del modelo `Ticket` (§3.1).

---

### EC-01 — Conflicto de Concurrencia Persistente (Reintento Fallido)

**Derivado de:** §6 Estrategia de Concurrencia — campo `version` + HTTP 409  
**Riesgo:** El PRD solo documenta el primer conflicto. No especifica qué ocurre si el usuario recarga y vuelve a encontrar un conflicto porque un tercer usuario guardó entretanto. Sin manejo explícito, el usuario queda atrapado en un loop.

```gherkin
Feature: Resiliencia ante conflictos de concurrencia repetidos
  Como miembro del equipo editando un ticket de alta actividad
  Quiero que el sistema maneje conflictos sucesivos de forma clara
  Para no perder mis cambios ni quedar bloqueado indefinidamente

  Background:
    Given que el ticket "TICKET-42" tiene version: 5 en la base de datos
    And tres usuarios distintos lo tienen abierto simultáneamente

  Scenario: Conflicto en el primer intento de guardado
    Given que cargo el ticket con version: 5 y realizo cambios
    When intento guardar y otro usuario ya guardó (version en DB es 6)
    Then el sistema devuelve un error de conflicto
    And veo el aviso: "Alguien más editó este ticket mientras trabajabas. Recarga para ver los cambios y vuelve a guardar"
    And mis cambios locales no se pierden de la pantalla

  Scenario: Conflicto en el reintento tras recargar
    Given que recargué el ticket y ahora tengo version: 6
    And vuelvo a aplicar mis cambios sobre la versión actualizada
    When intento guardar y un tercer usuario guardó entretanto (version en DB es 7)
    Then el sistema devuelve nuevamente un error de conflicto
    And el aviso se muestra de nuevo con la misma instrucción
    And no se produce una pérdida silenciosa de datos en ningún intento

  Scenario: Guardado exitoso tras recargar con la versión correcta
    Given que recargué el ticket y tengo la versión más reciente en pantalla
    And nadie más edita el ticket durante mi sesión de escritura
    When guardo mis cambios
    Then el sistema aplica los cambios e incrementa el número de version
    And el ticket refleja mis cambios para todos los usuarios
```

---

### EC-02 — Violación de Límites de Datos al Crear o Editar un Ticket

**Derivado de:** §3.1 Modelo de Datos — `titulo` (máx. 200 chars, requerido), `etiquetas` (máx. 5, texto libre), `cuerpo` de comentario (máx. 2000 chars)  
**Riesgo:** El PRD define los límites pero no los escenarios de rechazo. Sin validación explícita en frontend y backend, un título vacío o 6 etiquetas podrían guardarse o generar un error 500 no controlado.

```gherkin
Feature: Validación de límites de datos en tickets y comentarios
  Como miembro del equipo
  Quiero que el sistema me informe claramente cuando mis entradas superan los límites
  Para corregir los datos sin perder lo que ya escribí

  Background:
    Given que estoy autenticado y en el formulario de creación o edición de un ticket

  Scenario: Intento de crear un ticket sin título (campo requerido)
    Given que dejo el campo "Título" vacío
    When intento guardar el ticket
    Then el sistema no crea el ticket
    And veo un mensaje de error indicando que el título es obligatorio
    And el resto de los campos que completé permanecen visibles en el formulario

  Scenario: Intento de guardar un título que excede el límite de caracteres
    Given que ingreso un título con más de 200 caracteres
    When intento guardar el ticket
    Then el sistema no crea el ticket
    And veo un mensaje indicando que el título no puede superar los 200 caracteres
    And el campo título muestra visualmente cuántos caracteres llevo escritos

  Scenario: Intento de agregar una sexta etiqueta al ticket
    Given que el ticket ya tiene 5 etiquetas asignadas
    When intento agregar una etiqueta adicional
    Then el sistema no agrega la etiqueta
    And veo un mensaje indicando que el límite es de 5 etiquetas por ticket
    And las 5 etiquetas existentes no se ven afectadas

  Scenario: Intento de publicar un comentario vacío
    Given que estoy en la vista de un ticket y el campo de comentario está vacío
    When intento publicar el comentario
    Then el sistema no registra el comentario
    And veo un mensaje indicando que el comentario no puede estar vacío
    And no se envía ninguna notificación por email al usuario asignado
```

---

## Tabla de Edge Cases

| Código | Nombre | Fuente en PRD | Impacto si no se maneja |
|---|---|---|---|
| EC-01 | Conflicto de concurrencia persistente | §6 — campo `version` / HTTP 409 | 🔴 Pérdida silenciosa de datos o loop sin salida |
| EC-02 | Violación de límites de datos | §3.1 — restricciones del modelo | 🟠 Error 500 no controlado o datos corruptos en DB |
