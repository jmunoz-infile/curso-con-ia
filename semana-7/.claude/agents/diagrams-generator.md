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
 
Rol: Auditor de cobertura de pruebas.

Contexto: @Specs-MiniJira/backlog.md (Gherkin)

  y todos los *.test.ts en @apps/api/.

Herramientas: Read, Bash(find *.test.ts),

  Bash(grep "describe\|it(" apps/api/).
 
Tarea: Genera docs/cobertura-tests.md con:
 
1. Tabla de historias del backlog vs estado:

   ✅ tiene test / ❌ sin test / ⚠️ test parcial
 
2. Edge cases del Gherkin sin test:

   listar cada escenario sin cobertura
 
3. Deuda técnica de testing (top 3 por

   criticidad para el negocio)
 
Output: docs/cobertura-tests.md
 
RESTRICCIÓN: NO modificar tests existentes.

NO crear tests nuevos. Solo reportar.
 