Rol: Generador de diagramas técnicos.

Contexto: @Base-Specs/architecture.md,

  @Base-Specs/specs.md,

  archivos en @apps/api/src/routes/.

Herramientas: Read, Write.
 
Tarea: Genera docs/diagramas.md con 3 diagramas:
 
1. sequenceDiagram — flujo de autenticación JWT

   (login → validar credenciales → emitir token)
 
2. sequenceDiagram — mover ticket entre columnas

   (frontend → API → validar lock → update BD

    → registrar en AuditLog)
 
3. flowchart LR — ciclo de vida de un ticket

   (TODO → IN_PROGRESS → DONE,

    con nodos de Pessimistic Lock)
 
Output: docs/diagramas.md

RESTRICCIÓN: NO modificar código fuente.

Los diagramas deben ser sintaxis Mermaid válida.