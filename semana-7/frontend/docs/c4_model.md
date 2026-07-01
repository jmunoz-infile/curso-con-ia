# Modelo C4 — Nivel de Contenedores: Mini Jira

**Versión:** 1.0 | **Fecha:** 2026-06-14  
**Autor:** Arquitecto de Software  
**Referencia:** PRD Mini Jira v1.0 (specs.md)

---

## Diagrama de Contenedores (C4 Level 2)

```mermaid
C4Container
    title Diagrama de Contenedores — Mini Jira (Herramienta Interna de Gestión)

    Person(user_regular, "Usuario Regular", "Miembro del equipo con rol 'user'. Crea y gestiona sus propios tickets.")
    Person(admin, "Administrador", "Miembro con rol 'admin'. Asigna tickets, gestiona usuarios y tiene acceso total.")

    System_Boundary(mini_jira, "Mini Jira") {

        Container(spa, "Single-Page Application", "React 18, React Router 6, Zustand, Recharts", "Interfaz web del board de tickets, dashboard de métricas y gestión de usuarios. Soporta modo oscuro con CSS Variables.")

        Container(api, "API REST", "Node.js 20 LTS, Express 4, JWT", "Expone endpoints REST para autenticación, CRUD de tickets, comentarios y métricas. Aplica la matriz de permisos y el control de concurrencia optimista (campo version + HTTP 409).")

        Container(notification_worker, "Servicio de Notificaciones", "Node.js, Nodemailer 6", "Procesa eventos de asignación de tickets y nuevos comentarios. Genera y envía emails transaccionales con plantillas HTML.")

        ContainerDb(db, "Base de Datos", "PostgreSQL 16", "Almacena usuarios, tickets (con campo 'version' para concurrencia optimista), comentarios y etiquetas. Esquema gestionado con migraciones de Prisma ORM.")
    }

    System_Ext(smtp, "Servidor SMTP", "SMTP corporativo o SendGrid (capa gratuita). Entrega los emails transaccionales a los destinatarios finales.")

    Rel(user_regular, spa, "Accede al board, crea/edita sus tickets, filtra, comenta", "HTTPS / Browser")
    Rel(admin, spa, "Gestiona todos los tickets, asigna usuarios, accede al panel admin", "HTTPS / Browser")

    Rel(spa, api, "Consume endpoints REST. Envía campo 'version' en cada actualización para control de concurrencia", "JSON / HTTPS")

    Rel(api, db, "Lee y escribe entidades (tickets, usuarios, comentarios). Verifica campo 'version' antes de persistir", "SQL / TLS (Prisma ORM)")

    Rel(api, notification_worker, "Emite evento al confirmar asignación o nuevo comentario", "Llamada interna / función asíncrona")

    Rel(notification_worker, db, "Consulta datos del ticket y del usuario asignado para construir el email", "SQL / TLS (Prisma ORM)")

    Rel(notification_worker, smtp, "Envía email transaccional: asignación o nuevo comentario en ticket", "SMTP / TLS")

    Rel(smtp, user_regular, "Entrega email: 'Te asignaron un ticket' / 'Nuevo comentario en tu ticket'", "Email")
    Rel(smtp, admin, "Entrega email si el admin es el asignado de un ticket con actividad", "Email")

    UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```

---

## Decisiones de Arquitectura Reflejadas

| Decisión | Contenedor | Justificación (PRD §) |
|---|---|---|
| SPA desacoplada del backend | `React SPA` | Permite despliegue independiente y facilita la evolución de la UI sin tocar la API (§9) |
| JWT stateless (8h) | `API REST` | Sin estado de sesión en servidor para los 10 usuarios del equipo (§9) |
| Campo `version` en PostgreSQL | `Base de Datos` | Implementa bloqueo optimista; detecta ediciones concurrentes sin locks de DB (§6) |
| HTTP 409 como contrato de concurrencia | `API REST → SPA` | La SPA muestra aviso claro al usuario sin pérdida silenciosa de datos (§6) |
| Notificaciones asíncronas | `Servicio de Notificaciones` | El envío de email no bloquea la respuesta al usuario que guarda el ticket (§8) |
| Soft-delete (archivado) | `Base de Datos` | Los tickets archivados persisten para métricas históricas del dashboard (§5, §7) |

---

## Límites del Sistema (Out-of-Scope v1)

> Los siguientes elementos **no aparecen** en el diagrama porque están excluidos de v1 según el PRD:
> - WebSockets / notificaciones en tiempo real
> - Almacenamiento de archivos adjuntos (S3 o similar)
> - API pública externa
> - SSO / Google Workspace (autenticación propia en v1)
