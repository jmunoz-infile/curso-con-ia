-- =============================================================
-- Mini Jira — Mock Data (Seed)
-- =============================================================
-- INSTRUCCIONES SUPABASE LOCAL (supabase CLI):
--   1. Copia este archivo en supabase/seed.sql
--   2. Ejecuta: supabase db reset   (aplica schema + seed)
--
-- INSTRUCCIONES SUPABASE CLOUD:
--   1. Crea los usuarios desde Dashboard > Authentication > Users
--      y reemplaza los UUIDs de abajo con los generados por Supabase.
--   2. Ejecuta el bloque desde "-- TAGS" en adelante en el SQL Editor.
-- =============================================================

-- -------------------------------------------------------
-- 1. AUTH.USERS  (solo necesario en entorno local con CLI)
--    En cloud, Supabase gestiona auth.users automáticamente.
-- -------------------------------------------------------
INSERT INTO auth.users (
    id,
    email,
    encrypted_password,
    email_confirmed_at,
    role,
    created_at,
    updated_at
) VALUES
(
    '11111111-1111-1111-1111-111111111111',
    'laura@minijira.dev',
    -- bcrypt de 'MiniJira2024!'
    '$2a$10$PxNlDZiDmPESRZ3dnkLcXOuXbBNDp5jV6sG5e6ZF5YrQWfJcHqXMa',
    NOW(), 'authenticated', NOW(), NOW()
),
(
    '22222222-2222-2222-2222-222222222222',
    'marcos@minijira.dev',
    '$2a$10$PxNlDZiDmPESRZ3dnkLcXOuXbBNDp5jV6sG5e6ZF5YrQWfJcHqXMa',
    NOW(), 'authenticated', NOW(), NOW()
),
(
    '33333333-3333-3333-3333-333333333333',
    'sofia@minijira.dev',
    '$2a$10$PxNlDZiDmPESRZ3dnkLcXOuXbBNDp5jV6sG5e6ZF5YrQWfJcHqXMa',
    NOW(), 'authenticated', NOW(), NOW()
);

-- -------------------------------------------------------
-- 2. USERS (tabla pública, extiende auth.users)
-- -------------------------------------------------------
INSERT INTO users (id, name, email, role, notifications_enabled, created_at) VALUES
(
    '11111111-1111-1111-1111-111111111111',
    'Laura García',
    'laura@minijira.dev',
    'admin',
    TRUE,
    NOW() - INTERVAL '30 days'
),
(
    '22222222-2222-2222-2222-222222222222',
    'Marcos Ruiz',
    'marcos@minijira.dev',
    'usuario',
    TRUE,
    NOW() - INTERVAL '28 days'
),
(
    '33333333-3333-3333-3333-333333333333',
    'Sofía Torres',
    'sofia@minijira.dev',
    'usuario',
    FALSE,
    NOW() - INTERVAL '25 days'
);

-- -------------------------------------------------------
-- 3. TAGS
-- -------------------------------------------------------
INSERT INTO tags (name, color) VALUES
    ('Frontend',       '#3b82f6'),
    ('Backend',        '#10b981'),
    ('Bug',            '#ef4444'),
    ('Documentación',  '#f59e0b'),
    ('Configuración',  '#8b5cf6');

-- -------------------------------------------------------
-- 4. TICKETS
-- -------------------------------------------------------
INSERT INTO tickets (
    title, description, status, priority, version,
    created_by, assigned_to, created_at, updated_at, archived_at
) VALUES
(
    -- Ticket 1: Por hacer
    'Diseñar pantalla de login',
    E'## Objetivo\nCrear la pantalla de autenticación usando **shadcn/ui**.\n\n## Criterios de aceptación\n- Formulario con campos email y contraseña\n- Validación en cliente con Zod\n- Mensaje de error genérico ante credenciales inválidas',
    'por_hacer', 'alta', 1,
    '11111111-1111-1111-1111-111111111111',  -- creado por Laura
    '33333333-3333-3333-3333-333333333333',  -- asignado a Sofía
    NOW() - INTERVAL '10 days',
    NOW() - INTERVAL '10 days',
    NULL
),
(
    -- Ticket 2: En progreso
    'Implementar endpoints de autenticación JWT',
    E'## Descripción\nDesarrollar los endpoints de login, refresh token y logout en Fastify.\n\n## Notas técnicas\n- Access token: 15 min de expiración\n- Refresh token: 7 días, rotación en cada uso\n- Almacenar refresh token en httpOnly cookie',
    'en_progreso', 'alta', 2,
    '11111111-1111-1111-1111-111111111111',  -- creado por Laura
    '22222222-2222-2222-2222-222222222222',  -- asignado a Marcos
    NOW() - INTERVAL '8 days',
    NOW() - INTERVAL '2 days',
    NULL
),
(
    -- Ticket 3: En revisión
    'Crear componente KanbanBoard con drag & drop',
    E'## Descripción\nImplementar el tablero Kanban usando **@dnd-kit/core**.\n\n## Columnas\n- Por hacer\n- En progreso\n- En revisión\n- Listo\n\nAl soltar una tarjeta en otra columna debe llamar a `PATCH /tickets/:id` con el nuevo estado.',
    'en_revision', 'alta', 3,
    '11111111-1111-1111-1111-111111111111',  -- creado por Laura
    '33333333-3333-3333-3333-333333333333',  -- asignado a Sofía
    NOW() - INTERVAL '7 days',
    NOW() - INTERVAL '1 day',
    NULL
),
(
    -- Ticket 4: Listo
    'Configurar Prisma con PostgreSQL y migraciones iniciales',
    E'## Descripción\nConectar Prisma al cliente PostgreSQL de Supabase y generar la migración base a partir del schema definido.\n\n## Tareas\n- [ ] Instalar `prisma` y `@prisma/client`\n- [ ] Configurar `DATABASE_URL` en `.env`\n- [ ] Ejecutar `prisma migrate dev --name init`',
    'listo', 'media', 4,
    '22222222-2222-2222-2222-222222222222',  -- creado por Marcos
    '22222222-2222-2222-2222-222222222222',  -- asignado a sí mismo
    NOW() - INTERVAL '15 days',
    NOW() - INTERVAL '5 days',
    NULL
),
(
    -- Ticket 5: Por hacer
    'Documentar endpoints REST en OpenAPI',
    E'## Descripción\nGenerar la especificación OpenAPI 3.1 para todos los endpoints del API Server.\n\nFastify expone automáticamente el schema JSON de Zod; revisar el plugin `@fastify/swagger`.',
    'por_hacer', 'baja', 1,
    '22222222-2222-2222-2222-222222222222',  -- creado por Marcos
    NULL,                                    -- sin asignar
    NOW() - INTERVAL '3 days',
    NOW() - INTERVAL '3 days',
    NULL
);

-- -------------------------------------------------------
-- 5. TICKET_TAGS
-- -------------------------------------------------------
-- Ticket 1 (login screen): Frontend
INSERT INTO ticket_tags (ticket_id, tag_id)
    SELECT t.id, tg.id FROM tickets t, tags tg
    WHERE t.title = 'Diseñar pantalla de login'
      AND tg.name = 'Frontend';

-- Ticket 2 (JWT endpoints): Backend
INSERT INTO ticket_tags (ticket_id, tag_id)
    SELECT t.id, tg.id FROM tickets t, tags tg
    WHERE t.title = 'Implementar endpoints de autenticación JWT'
      AND tg.name = 'Backend';

-- Ticket 3 (Kanban): Frontend
INSERT INTO ticket_tags (ticket_id, tag_id)
    SELECT t.id, tg.id FROM tickets t, tags tg
    WHERE t.title = 'Crear componente KanbanBoard con drag & drop'
      AND tg.name = 'Frontend';

-- Ticket 4 (Prisma): Backend + Configuración
INSERT INTO ticket_tags (ticket_id, tag_id)
    SELECT t.id, tg.id FROM tickets t, tags tg
    WHERE t.title = 'Configurar Prisma con PostgreSQL y migraciones iniciales'
      AND tg.name IN ('Backend', 'Configuración');

-- Ticket 5 (Docs): Documentación
INSERT INTO ticket_tags (ticket_id, tag_id)
    SELECT t.id, tg.id FROM tickets t, tags tg
    WHERE t.title = 'Documentar endpoints REST en OpenAPI'
      AND tg.name = 'Documentación';

-- -------------------------------------------------------
-- 6. COMMENTS
-- -------------------------------------------------------
INSERT INTO comments (ticket_id, author_id, body, created_at, edited_at)
SELECT
    t.id,
    '22222222-2222-2222-2222-222222222222',
    E'Confirmado: el refresh token se guarda en cookie httpOnly con `SameSite=Strict`.\nYa tengo el endpoint `/auth/refresh` funcionando en local.',
    NOW() - INTERVAL '1 day',
    NULL
FROM tickets t
WHERE t.title = 'Implementar endpoints de autenticación JWT';

INSERT INTO comments (ticket_id, author_id, body, created_at, edited_at)
SELECT
    t.id,
    '33333333-3333-3333-3333-333333333333',
    E'Tengo una duda sobre el diseño: ¿el fondo del login debe ser blanco sólido o con el gradiente sutil del mockup? @laura confirma por favor.',
    NOW() - INTERVAL '9 days',
    NULL
FROM tickets t
WHERE t.title = 'Diseñar pantalla de login';

INSERT INTO comments (ticket_id, author_id, body, created_at, edited_at)
SELECT
    t.id,
    '11111111-1111-1111-1111-111111111111',
    E'Blanco sólido, sin gradiente. Seguimos el criterio minimalista del PRD.',
    NOW() - INTERVAL '8 days 22 hours',
    NULL
FROM tickets t
WHERE t.title = 'Diseñar pantalla de login';

-- -------------------------------------------------------
-- 7. MENTIONS
-- -------------------------------------------------------
-- Sofía menciona a Laura en el comentario del ticket 1
INSERT INTO mentions (comment_id, user_id)
SELECT
    c.id,
    '11111111-1111-1111-1111-111111111111'  -- Laura
FROM comments c
WHERE c.body LIKE '%@laura%';
