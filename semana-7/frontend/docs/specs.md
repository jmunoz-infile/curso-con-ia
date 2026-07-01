# PRD — Mini Jira (Herramienta Interna de Gestión)

**Versión:** 1.0  
**Fecha:** 2026-06-14  
**Autor:** PM Senior (basado en kick-off del 24 de octubre)  
**Stakeholders:** Laura (PO), Marcos (Tech Lead), Sofía (Dev Junior), Roberto (PM)  
**Estado:** 🟡 Pendiente de aprobación de stakeholders

---

## 1. Visión General

Mini Jira es una herramienta web interna de gestión de tareas diseñada para un equipo de 10 personas. Su propósito es centralizar el seguimiento de trabajo mediante tickets, reemplazando el uso informal de listas y correos. La estética prioriza la simplicidad y la claridad visual (referencia: diseño estilo Apple — blanco, limpio, sombras suaves), con soporte de modo oscuro.

**Objetivo de negocio:** Proveer visibilidad del trabajo del equipo al management mediante un dashboard de métricas mensual, sin depender de herramientas externas de pago.

---

## 2. Alcance

### ✅ In-Scope (v1 — 3 semanas)

| # | Feature | Descripción |
|---|---|---|
| 1 | **Autenticación** | Login con email/contraseña. Dos roles: `admin` y `user`. |
| 2 | **Gestión de Tickets** | Crear, editar, archivar tickets propios. Ver todos los tickets del equipo. |
| 3 | **Estados del Ticket** | Cuatro estados: `Por Hacer → En Progreso → Review → Listo` |
| 4 | **Campos del Ticket** | Título, descripción, estado, prioridad (Alta/Media/Baja), asignado (una persona), fecha de vencimiento, etiquetas (texto libre, máx. 5 por ticket) |
| 5 | **Asignación** | Un admin puede asignar/reasignar tickets a cualquier usuario. |
| 6 | **Comentarios** | Cualquier usuario puede comentar en cualquier ticket visible. |
| 7 | **Filtros** | Filtrar tickets por: estado, prioridad, asignado, etiqueta, rango de fechas. |
| 8 | **Notificaciones por email** | Envío de email cuando: (a) te asignan un ticket, (b) alguien comenta en un ticket donde eres asignado. |
| 9 | **Dashboard de Métricas** | Vista de equipo: tickets cerrados (estado `Listo`) por mes calendario. Accesible para todos. |
| 10 | **Modo oscuro** | Toggle manual guardado en preferencias del usuario. |

### ❌ Out-of-Scope (v1)

| Feature | Razón de exclusión |
|---|---|
| Múltiples proyectos o boards | Incrementa complejidad de permisos. Un único board compartido en v1. |
| Adjuntos/archivos en tickets | Requiere gestión de almacenamiento (S3 o similar). |
| Integración con calendarios externos | Fuera del core de la herramienta. |
| Notificaciones en tiempo real (WebSockets) | Email es suficiente para v1. |
| @menciones en comentarios | Queda pendiente para v2 junto con notificaciones avanzadas. |
| Métricas por usuario individual | Solo métricas de equipo en v1 para evitar fricción cultural. |
| Reportes exportables (PDF/Excel) | No fue solicitado explícitamente. |
| API pública | Herramienta interna, no requiere API externa en v1. |

---

## 3. Modelo de Datos

### 3.1 Ticket

```
Ticket {
  id:             UUID (PK)
  titulo:         string (requerido, máx. 200 chars)
  descripcion:    text (opcional)
  estado:         enum ['por_hacer', 'en_progreso', 'review', 'listo']
  prioridad:      enum ['alta', 'media', 'baja'] (default: 'media')
  asignado_a:     FK → User (nullable)
  creado_por:     FK → User (requerido)
  fecha_vcto:     date (opcional)
  etiquetas:      string[] (máx. 5, texto libre)
  archivado:      boolean (default: false)
  archivado_en:   timestamp (nullable)
  creado_en:      timestamp
  actualizado_en: timestamp
  version:        integer (para control de concurrencia optimista)
}
```

### 3.2 Comentario

```
Comentario {
  id:        UUID (PK)
  ticket_id: FK → Ticket
  autor_id:  FK → User
  cuerpo:    text (requerido, máx. 2000 chars)
  creado_en: timestamp
}
```

### 3.3 Usuario

```
User {
  id:             UUID (PK)
  nombre:         string
  email:          string (único)
  password_hash:  string
  rol:            enum ['admin', 'user']
  tema:           enum ['light', 'dark'] (default: 'light')
  activo:         boolean (default: true)
  creado_en:      timestamp
}
```

---

## 4. Matriz de Permisos

> **Decisión adoptada:** El sistema es un board compartido de equipo. Los usuarios pueden *ver* todos los tickets pero solo *modificar* los propios. Los admins tienen acceso total.

| Acción | `user` (propio ticket) | `user` (ticket ajeno) | `admin` |
|---|:---:|:---:|:---:|
| Ver tickets (activos) | ✅ | ✅ | ✅ |
| Ver tickets archivados | ✅ (solo propios) | ❌ | ✅ |
| Crear ticket | ✅ | — | ✅ |
| Editar título/descripción | ✅ | ❌ | ✅ |
| Cambiar estado | ✅ | ❌ | ✅ |
| Asignar/reasignar ticket | ❌ | ❌ | ✅ |
| Archivar ticket | ✅ | ❌ | ✅ |
| Desarchivar ticket | ❌ | ❌ | ✅ |
| Comentar en cualquier ticket | ✅ | ✅ | ✅ |
| Editar/borrar comentario propio | ✅ | — | ✅ |
| Ver dashboard de métricas | ✅ | — | ✅ |
| Gestionar usuarios (crear/desactivar) | ❌ | — | ✅ |

> ⚠️ **Pendiente de confirmación:** ¿Puede un `user` cambiar el estado de un ticket que tiene asignado pero que no creó él?  
> **Asunción actual:** Sí puede, ya que es el responsable del trabajo.

---

## 5. Ciclo de Vida del Ticket (Archivado)

```
[Activo] ──────────────────────────────▶ [Archivado]
    │   (acción: archivar, botón = "Eliminar")       │
    │                                                  │
    │   ← Solo admin puede "Desarchivar" ─────────────┘
```

**Reglas:**
- El botón en la UI se llama **"Eliminar"**, pero la acción real es **archivar** (soft-delete).
- Los tickets archivados **no aparecen** en el board principal ni en los filtros por defecto.
- Los tickets archivados **sí se incluyen** en el dashboard de métricas históricas.
- Un ticket en estado `Listo` puede ser archivado. Ambos son estados independientes.
- No existe eliminación permanente de datos en v1.

---

## 6. Estrategia de Concurrencia

> **Decisión adoptada:** Bloqueo optimista basado en campo `version`.

**Mecanismo:**
1. Al abrir un ticket para edición, el cliente recibe el campo `version` actual (ej.: `version: 5`).
2. Al guardar, el cliente envía `version: 5` junto con los cambios.
3. El servidor verifica: si `version` en DB sigue siendo `5`, aplica los cambios e incrementa a `version: 6`.
4. Si `version` en DB es ya `6` (otro usuario guardó antes), el servidor devuelve **HTTP 409 Conflict**.
5. La UI muestra al usuario un aviso: *"Alguien más editó este ticket mientras trabajabas. Recarga para ver los cambios y vuelve a guardar."*

**Justificación:** Evita pérdida silenciosa de datos (Last-write-wins descartado) sin añadir la complejidad UX de locks visibles. Es el estándar para herramientas de este tipo.

---

## 7. Dashboard de Métricas

**Definición de "ticket cerrado" para métricas:**
> Un ticket cuya transición al estado `Listo` ocurrió dentro del mes calendario consultado, independientemente de cuándo fue creado.

**Vistas disponibles en v1:**
- Tickets cerrados por mes (últimos 6 meses) — gráfica de barras.
- Distribución actual por estado — gráfica de dona.
- Accesible para todos los roles (`admin` y `user`).

---

## 8. Notificaciones por Email

**Disparadores en v1:**

| Evento | Destinatario |
|---|---|
| Ticket asignado a ti | Usuario asignado |
| Nuevo comentario en ticket donde eres asignado | Usuario asignado al ticket |

**Disparadores excluidos de v1:** @menciones, cambios de estado, cambios de prioridad.

**Implementación:** Servicio de envío transaccional (Nodemailer + SMTP propio, o SendGrid en capa gratuita). Plantillas HTML simples, con texto plano como fallback.

---

## 9. Stack Tecnológico Propuesto

> **Basado en la mención explícita de Marcos ("React con Node") en la reunión.**

### Frontend

| Tecnología | Versión | Justificación |
|---|---|---|
| **React** | 18.x | Mencionado explícitamente por Marcos. Ecosistema maduro. |
| **React Router** | 6.x | Navegación entre vistas (Board, Dashboard, Admin). |
| **Zustand** | 4.x | Estado global ligero (sesión, tema). Evita boilerplate de Redux. |
| **CSS Modules + CSS Variables** | — | Permite modo oscuro nativo con variables, sin dependencia de librerías de UI. |
| **Recharts** | 2.x | Gráficas del dashboard. Ligero y basado en SVG. |

### Backend

| Tecnología | Versión | Justificación |
|---|---|---|
| **Node.js** | 20.x LTS | Mencionado explícitamente por Marcos. |
| **Express** | 4.x | Framework minimalista, suficiente para la escala de 10 usuarios. |
| **Prisma ORM** | 5.x | Solución a la pregunta de Sofía sobre ORM. Migrations versionadas, ideal si los estados cambian. |
| **PostgreSQL** | 16.x | Base de datos relacional (preferencia de Marcos). Soporta control de concurrencia con campo `version`. |
| **JWT** | — | Autenticación stateless. Tokens con expiración de 8h. |
| **Nodemailer** | 6.x | Envío de emails de notificación. |

### Infraestructura

| Componente | Herramienta |
|---|---|
| Contenedores | Docker + Docker Compose (dev y prod) |
| Variables de entorno | `.env` + `dotenv` |
| Control de versiones | Git (rama `main` protegida, PRs requeridos) |

---

## 10. Criterios de Aceptación (Definition of Done — v1)

- [ ] Un usuario puede registrarse e iniciar sesión con email y contraseña.
- [ ] Un usuario puede crear un ticket con todos los campos definidos en §3.1.
- [ ] El board muestra columnas: `Por Hacer`, `En Progreso`, `Review`, `Listo`.
- [ ] Un admin puede asignar un ticket a cualquier usuario.
- [ ] Al archivar un ticket, este desaparece del board pero persiste en base de datos.
- [ ] Un usuario recibe email al serle asignado un ticket.
- [ ] El dashboard muestra tickets cerrados por mes (últimos 6 meses).
- [ ] El modo oscuro persiste entre sesiones.
- [ ] Ante edición concurrente, el sistema devuelve error 409 y la UI muestra aviso.
- [ ] El sistema es funcional con hasta 10 usuarios simultáneos sin degradación.

---

## 11. Riesgos y Deuda Técnica Conocida

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| El plazo de 3 semanas es insuficiente para todas las features | Alta | Alto | Negociar con dirección: tickets + estados en semana 1, comentarios + emails en semana 2, dashboard + modo oscuro en semana 3. |
| El modelo de permisos cambie tras arrancar el desarrollo | Media | Alto | Centralizar la lógica de permisos en un módulo/middleware único desde el día 1. |
| Los estados del ticket cambien (añadir "Bloqueado") | Media | Medio | Usar enum en DB con migrations de Prisma (no valores hardcodeados en código). |
| Pérdida de datos por concurrencia si se omite el campo `version` | Baja (si se implementa correctamente) | Alto | Incluir campo `version` en el schema desde la primera migration. |

---

## 12. Preguntas Abiertas (requieren respuesta antes de iniciar desarrollo)

1. **Permisos:** ¿Puede un `user` cambiar el estado de un ticket que tiene asignado pero que fue creado por otro usuario?
2. **Autenticación:** ¿Se usarán las cuentas corporativas existentes (SSO/Google Workspace) o credenciales propias del sistema?
3. **Dashboard:** ¿Las métricas del dashboard son visibles para todos los usuarios o solo para `admin`?
4. **Emails:** ¿Hay un servidor SMTP corporativo disponible o se contrata un servicio externo (SendGrid, Resend)?
5. **Despliegue:** ¿Dónde se despliega? ¿Servidor propio, VPS, o plataforma cloud? ¿Hay un entorno de staging?
