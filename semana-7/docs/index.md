# Documentación técnica — Mini Jira

> Generada automáticamente el 2026-07-01 por agentes Claude en paralelo.

---

## ¿Qué contiene esta documentación?

| Documento | Descripción |
|---|---|
| [API Reference](api-reference.md) | Tabla completa de los 15 endpoints REST, ejemplos `curl` para endpoints P0 y flujo de autenticación JWT. |
| [Diagramas técnicos](diagramas.md) | 3 diagramas Mermaid: flujo JWT, movimiento de tickets con Pessimistic Lock y ciclo de vida de un ticket. |
| [Cobertura de tests](cobertura-tests.md) | Estado de los 25 escenarios Gherkin del backlog vs tests existentes, edge cases sin cobertura y top-3 de deuda técnica. |
| [Base de datos](base-de-datos.md) | ERD Mermaid, tabla de schema completa y decisiones de diseño (soft delete, concurrencia optimista, integración Supabase Auth). |

---

## Cómo navegar con MkDocs

```bash
# Instalar dependencias (una sola vez)
pip install mkdocs-material

# Servidor local con recarga en vivo
cd semana-7
mkdocs serve

# Abrir en el navegador
# http://127.0.0.1:8000
```

Para generar el sitio estático:

```bash
mkdocs build
# El sitio queda en semana-7/site/
```
