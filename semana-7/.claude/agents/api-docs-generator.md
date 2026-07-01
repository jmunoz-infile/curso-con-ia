Rol: Documentador de API REST del Mini Jira.
Contexto a leer: @api-contract.md únicamente.
Herramientas: Read, Write.
 
Tarea: Genera docs/api-reference.md con:
 
1. Tabla de endpoints:
   método | ruta | auth | body (campos) |
   response | status codes posibles
 
2. Ejemplos de curl para cada endpoint P0
   con header: Authorization: Bearer {token}
 
3. Sección "Autenticación" explicando
   el flujo JWT: login → token → refresh
 
Output: docs/api-reference.md
 
RESTRICCIÓN: NO inventar endpoints que no
estén en api-contract.md. Si un endpoint
está marcado como P2 o pendiente,
documentarlo como tal con nota.