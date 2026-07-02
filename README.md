# Curso SDD — Software Development with AI

Repositorio del curso de desarrollo de software asistido por IA usando **Claude Code**. Cada semana aborda una fase del ciclo de vida de un producto real: desde la especificación hasta el backend en producción, con agentes automatizando tareas de documentación, seguridad y testing.

El proyecto central es **Mini Jira**: un tablero Kanban con autenticación JWT, gestión de tickets y control de concurrencia.

---

## Estructura del repositorio

```
.
├── semana-3/   Fundamentos: CLI de Claude, primeros prompts y dashboard HTML
├── semana-4/   Frontend React + TypeScript + Vite con Drag & Drop (KanbanBoard)
├── semana-5/   Especificaciones técnicas, contratos de API y scaffolding completo
├── semana-6/   Backend Next.js + Supabase + Docker · Auditoría OWASP
└── semana-7/   Agentes Claude en paralelo · Documentación técnica automatizada
```

---

## Progresión por semana

### Semana 3 — Primeros pasos con Claude
Exploración del CLI de Claude Code: comandos básicos, prompts de especificación y un dashboard HTML estático como primer artefacto.

### Semana 4 — Frontend Mini Jira
Proyecto Vite + React 18 + TypeScript con:
- Componentes `KanbanBoard`, `KanbanColumn`, `TaskCard`
- Drag & Drop nativo con `@hello-pangea/dnd`
- Sistema de temas (design tokens), layout con Sidebar y Header
- Path aliases configurados en Vite

### Semana 5 — Especificaciones y contrato de API
Técnica de **entrevista socrática** con Claude para extraer requerimientos sin ambigüedad. Produce:
- `frontend-specs.md`: stack, modelo de datos, arquitectura de componentes
- `api-contracts.md`: contrato de API REST v1
- `database-schema.yaml`: esquema de base de datos

### Semana 6 — Backend + Seguridad
Backend completo en **Next.js 15** con Supabase como base de datos:
- Autenticación JWT propia (no Supabase Auth)
- Endpoints P0: auth, tickets, comentarios, usuarios, métricas
- Bloqueo optimista de tickets + AuditLog atómico
- Documentación OpenAPI con Swagger UI
- Contenedor Docker listo para despliegue
- **Auditoría OWASP Top 10** — 14 hallazgos documentados (2 críticos)

### Semana 7 — Agentes Claude en paralelo
Sistema multi-agente de documentación técnica automatizada:

| Agente | Output |
|---|---|
| `api-docs-generator` | `docs/api-reference.md` |
| `diagrams-generator` | `docs/diagramas.md` (3 diagramas Mermaid) |
| `tests-checker` | `docs/cobertura-tests.md` |
| `db-docs-generator` | `docs/base-de-datos.md` |
| `docs-orchestrator` | Lanza los 4 en paralelo + genera `mkdocs.yml` |

---

## Stack tecnológico

| Capa | Tecnologías |
|---|---|
| Frontend | React 18, TypeScript, Vite, MUI / Tailwind CSS, Zustand |
| Backend | Next.js 15 (API routes), Zod, JWT |
| Base de datos | Supabase (PostgreSQL) |
| Infraestructura | Docker, docker-compose |
| Documentación | MkDocs Material, Mermaid |
| IA | Claude Code (CLI), agentes subagente con herramientas paralelas |

---

## Cómo usar cada semana

Cada directorio `semana-N/` es autónomo. Consulta el `README.md` o los archivos `Dev-Phases/` dentro de cada uno para instrucciones específicas.

Para levantar el backend de semana-6 o semana-7:

```bash
cd semana-7/backend
cp .env.example .env   # completar variables
docker-compose up
```

Para ver la documentación técnica de semana-7:

```bash
cd semana-7
pip install mkdocs-material
mkdocs serve            # http://127.0.0.1:8000
```
