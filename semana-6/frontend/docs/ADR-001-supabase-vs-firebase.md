# ADR-001 — Uso de Supabase en lugar de Firebase como Backend-as-a-Service para Mini Jira MVP

**Estado:** ✅ Aceptada  
**Fecha:** 2026-06-14  
**Autores:** Arquitecto de Software, Tech Lead (Marcos)  
**Revisores:** Laura (PO), Roberto (PM)  
**Referencia:** PRD Mini Jira v1.0 (specs.md) — §9 Stack Tecnológico, §6 Concurrencia, §3 Modelo de Datos

---

## 1. Contexto

Mini Jira es una herramienta web interna de gestión de tickets para un equipo de **10 personas**, con un plazo de entrega de **3 semanas**. El PRD define un stack React + Node.js + PostgreSQL, pero el equipo evaluó si reemplazar la capa de backend personalizada (Express + Prisma + JWT manual) por un **Backend-as-a-Service (BaaS)** que reduzca el tiempo de desarrollo inicial y acelere el MVP.

Las dos opciones bajo evaluación fueron **Supabase** y **Firebase**. Ambas ofrecen autenticación, base de datos y APIs autogeneradas, pero con modelos de datos y filosofías distintas.

### Restricciones del proyecto relevantes para esta decisión

- Modelo de datos **estrictamente relacional**: `tickets`, `usuarios`, `comentarios`, con claves foráneas y un campo `version` (integer) para control de concurrencia optimista (PRD §6).
- Dashboard de métricas que requiere **consultas SQL agregadas** (tickets cerrados por mes calendario, distribución por estado — PRD §7).
- Matriz de **permisos granulares** por rol (`admin` / `user`) sobre filas individuales (PRD §4).
- El equipo tiene experiencia previa en SQL/PostgreSQL (mencionado por Marcos en reunión de kick-off).
- Restricción de **no vendor lock-in** fuerte, dado que la herramienta podría migrarse a servidor propio en v2.

---

## 2. Opciones Evaluadas

### Opción A — Supabase

> PostgreSQL gestionado + Auth + API REST/GraphQL autogenerada + Row Level Security (RLS) + SDK de cliente

| Criterio | Evaluación |
|---|---|
| **Motor de BD** | PostgreSQL 15 — totalmente relacional, soporta UUID, enums, timestamps, campo `version` integer nativo |
| **Modelo de datos** | SQL estándar con migraciones versionadas (compatible con Prisma o SQL puro) |
| **Autenticación** | Auth integrado con JWT, sesiones, roles personalizados. Compatible con el flujo de 8h definido en PRD §9 |
| **Permisos a nivel de fila** | Row Level Security (RLS) nativo en PostgreSQL — ideal para la matriz de permisos del PRD §4 |
| **Consultas analíticas** | SQL completo disponible: `GROUP BY`, `DATE_TRUNC`, `FILTER` — soporta el dashboard de métricas PRD §7 sin procesamiento extra |
| **Concurrencia optimista** | Compatible de forma nativa: `UPDATE ... WHERE id = ? AND version = ?` funciona exactamente como especifica PRD §6 |
| **Open source / Self-hostable** | Sí — proyecto open source (Apache 2.0). Puede migrarse a servidor propio sin cambiar el esquema |
| **Capa gratuita** | 500 MB de BD, 50.000 solicitudes activas/mes — suficiente para 10 usuarios en MVP |
| **Curva de aprendizaje** | Baja para equipos con experiencia SQL. SDK de JavaScript con tipado TypeScript |

**Riesgos identificados:**
- La lógica de negocio compleja (ej. middleware de permisos, eventos de notificación) sigue requiriendo un pequeño servidor Node.js o Edge Functions de Supabase.
- RLS puede volverse complejo si los permisos evolucionan mucho (mitigado al centralizar políticas desde el día 1 — PRD §11).

---

### Opción B — Firebase (Firestore + Firebase Auth)

> Firestore (NoSQL documental) + Firebase Auth + Firebase Functions + Realtime Database

| Criterio | Evaluación |
|---|---|
| **Motor de BD** | Firestore — NoSQL documental (colecciones/documentos). Sin soporte nativo de joins ni transacciones complejas entre colecciones |
| **Modelo de datos** | Desnormalizado, requiere duplicar datos (ej. nombre del asignado en cada ticket) para consultas eficientes |
| **Autenticación** | Firebase Auth — robusto, bien documentado, pero genera dependencia total con el ecosistema Google |
| **Permisos a nivel de fila** | Firestore Security Rules — expresivas pero complejas, sin soporte para lógica SQL condicional |
| **Consultas analíticas** | **Limitado**: Firestore no soporta `GROUP BY` ni agregaciones nativas. El dashboard de métricas (PRD §7) requeriría colecciones adicionales o Cloud Functions para pre-calcular totales |
| **Concurrencia optimista** | Posible con Firestore Transactions, pero no es el patrón natural del sistema. El campo `version` del PRD §6 requiere implementación manual no estándar |
| **Open source / Self-hostable** | ❌ No — servicio propietario de Google. Migración futura costosa (vendor lock-in total) |
| **Capa gratuita** | Spark Plan: 1 GB de almacenamiento, 50K lecturas/día — suficiente para MVP pero con límites de lectura que impactan al dashboard |
| **Curva de aprendizaje** | Media-alta para equipos acostumbrados a SQL. Requiere repensar el modelo de datos relacional del PRD |

**Riesgos identificados:**
- El modelo documental de Firestore es **estructuralmente incompatible** con el modelo de datos relacional del PRD §3 (FK entre `tickets`, `usuarios`, `comentarios`).
- Las consultas del dashboard (tickets cerrados por mes) requieren **soluciones workaround** complejas (BigQuery export, colecciones de contadores, Cloud Functions).
- Vendor lock-in con Google Cloud imposibilita el despliegue en servidor propio mencionado en las preguntas abiertas del PRD §12.

---

## 3. Decisión

> **Se adopta Supabase** como plataforma BaaS para el MVP de Mini Jira.

La decisión se basa en la **alineación estructural** entre Supabase/PostgreSQL y los requisitos técnicos del PRD:

1. **El modelo de datos es relacional por diseño** (PRD §3). Forzarlo en Firestore implicaría reescribir el schema y asumir deuda técnica desde el día 1.
2. **La estrategia de concurrencia optimista** (campo `version` + `UPDATE ... WHERE version = ?`) es SQL puro y funciona de forma transparente en PostgreSQL sin adaptaciones.
3. **El dashboard de métricas** requiere agregaciones SQL (`GROUP BY mes`, `DATE_TRUNC`) que Firestore no soporta nativamente. Con Supabase, la query es directa.
4. **Row Level Security (RLS)** implementa la matriz de permisos del PRD §4 a nivel de base de datos, sin depender únicamente de validaciones en la capa de aplicación.
5. **Sin vendor lock-in**: Supabase es open source y el esquema PostgreSQL puede exportarse y desplegarse en cualquier servidor en v2.

---

## 4. Consecuencias

### ✅ Positivas

- **Velocidad de desarrollo**: Auth, API REST autogenerada y cliente SDK reducen el tiempo de setup de la capa backend en ~40% respecto a un Express + Prisma + JWT completamente personalizado.
- **Seguridad por defecto**: RLS garantiza que las políticas de acceso se aplican incluso si hay un bug en la lógica de la API.
- **Dashboard sin fricción**: Las queries de métricas del PRD §7 son SQL estándar ejecutables directamente desde el cliente o una Edge Function ligera.
- **Portabilidad**: El esquema PostgreSQL y los datos pueden migrarse a un servidor propio (`pg_dump`) sin reescribir código de aplicación.
- **Compatibilidad con el campo `version`**: El control de concurrencia optimista del PRD §6 funciona de forma nativa con `UPDATE ... AND version = ?` en PostgreSQL.

### ⚠️ Compromisos y deuda técnica asumida

- **Lógica de notificaciones**: Las notificaciones por email (PRD §8) no pueden ejecutarse directamente desde RLS. Se implementarán mediante **Supabase Edge Functions** (Deno) o un microservicio Node.js ligero que escuche los webhooks de Supabase Database.
- **RLS puede escalar en complejidad**: Si la matriz de permisos evoluciona (ej. permisos por proyecto en v2), las políticas RLS deberán refactorizarse. Mitigación: centralizar todas las políticas en un archivo `policies.sql` versionado desde el inicio.
- **Dependencia de la capa gratuita**: El plan gratuito de Supabase tiene límites (500 MB BD, pausa tras 1 semana de inactividad en proyectos gratuitos). Para producción real deberá evaluarse el plan Pro (~$25/mes).
- **Conocimiento de Supabase**: El equipo deberá invertir 1-2 días en familiarizarse con el SDK de Supabase y el modelo de RLS antes de iniciar el sprint 1.

### ❌ Lo que se descarta con esta decisión

- La opción de Firebase queda descartada para v1. Podría reevaluarse únicamente si en el futuro se requiere **sincronización en tiempo real** (actualmente out-of-scope — PRD §2), que es donde Firebase tiene ventaja técnica clara.

---

## 5. Revisión

Esta decisión debe revisarse si:

- El equipo supera los 10 usuarios y los límites del plan gratuito de Supabase resultan restrictivos.
- Se requiere sincronización en tiempo real (WebSockets) en v2, momento en que se evaluará Supabase Realtime vs Firebase Realtime Database.
- El despliegue en servidor propio (VPS/on-premise) se vuelve un requisito, en cuyo caso se activará la opción de self-hosting de Supabase.
