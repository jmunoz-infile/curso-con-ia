-- ================================================================
-- Mini Jira — Schema inicial para Supabase (PostgreSQL 15/16)
-- Basado en: specs.md §3 Modelo de Datos, §4 Matriz de Permisos,
--            §5 Ciclo de Vida, §6 Concurrencia
-- ================================================================

-- ── Extensiones ─────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto"; -- gen_random_uuid() en PG < 13

-- ── Tipos ENUM ──────────────────────────────────────────────────
CREATE TYPE rol_usuario      AS ENUM ('admin', 'user');
CREATE TYPE tema_usuario     AS ENUM ('light', 'dark');
CREATE TYPE estado_ticket    AS ENUM ('por_hacer', 'en_progreso', 'review', 'listo');
CREATE TYPE prioridad_ticket AS ENUM ('alta', 'media', 'baja');


-- ================================================================
-- TABLA: usuarios
-- Extiende auth.users de Supabase Auth. Solo almacena datos de perfil.
-- ================================================================
CREATE TABLE public.usuarios (
    id         UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    nombre     TEXT        NOT NULL,
    email      TEXT        NOT NULL UNIQUE,
    rol        rol_usuario NOT NULL DEFAULT 'user',
    tema       tema_usuario NOT NULL DEFAULT 'light',
    activo     BOOLEAN     NOT NULL DEFAULT TRUE,
    creado_en  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE  public.usuarios            IS 'Perfiles del equipo. Extiende auth.users de Supabase Auth.';
COMMENT ON COLUMN public.usuarios.rol        IS 'admin: acceso total. user: edita solo sus tickets (PRD §4).';
COMMENT ON COLUMN public.usuarios.tema       IS 'Preferencia de UI persistida entre sesiones (PRD §10).';
COMMENT ON COLUMN public.usuarios.activo     IS 'Soft-disable: solo admin puede desactivar usuarios (PRD §4).';


-- ================================================================
-- TABLA: tickets
-- ================================================================
CREATE TABLE public.tickets (
    id             UUID             PRIMARY KEY DEFAULT gen_random_uuid(),
    titulo         TEXT             NOT NULL CHECK (char_length(titulo) BETWEEN 1 AND 200),
    descripcion    TEXT,
    estado         estado_ticket    NOT NULL DEFAULT 'por_hacer',
    prioridad      prioridad_ticket NOT NULL DEFAULT 'media',
    creado_por     UUID             NOT NULL REFERENCES public.usuarios(id),
    asignado_a     UUID             REFERENCES public.usuarios(id),
    fecha_vcto     DATE,
    etiquetas      TEXT[]           NOT NULL DEFAULT '{}'
                                    CHECK (cardinality(etiquetas) <= 5),
    archivado      BOOLEAN          NOT NULL DEFAULT FALSE,
    archivado_en   TIMESTAMPTZ,
    creado_en      TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    version        INTEGER          NOT NULL DEFAULT 1
);

COMMENT ON TABLE  public.tickets               IS 'Core de la herramienta. Soft-delete via columna archivado (PRD §5).';
COMMENT ON COLUMN public.tickets.titulo        IS 'Requerido, máx. 200 chars. Validado con CHECK constraint (PRD §3.1).';
COMMENT ON COLUMN public.tickets.etiquetas     IS 'Máx. 5 etiquetas texto libre. Validado con CHECK cardinality (PRD §3.1).';
COMMENT ON COLUMN public.tickets.archivado     IS 'El botón UI se llama "Eliminar" pero es soft-delete. Solo admin puede revertir (PRD §5).';
COMMENT ON COLUMN public.tickets.version       IS 'Bloqueo optimista: cliente envía este valor; el server rechaza con HTTP 409 si no coincide (PRD §6).';
COMMENT ON COLUMN public.tickets.actualizado_en IS 'Actualizado automáticamente por trigger en cada UPDATE.';


-- ── Trigger: actualiza actualizado_en automáticamente ───────────
CREATE OR REPLACE FUNCTION public.fn_set_actualizado_en()
RETURNS TRIGGER AS $$
BEGIN
    NEW.actualizado_en = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tickets_actualizado_en
    BEFORE UPDATE ON public.tickets
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_set_actualizado_en();


-- ================================================================
-- TABLA: comentarios
-- ================================================================
CREATE TABLE public.comentarios (
    id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id  UUID        NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
    autor_id   UUID        NOT NULL REFERENCES public.usuarios(id),
    cuerpo     TEXT        NOT NULL CHECK (char_length(cuerpo) BETWEEN 1 AND 2000),
    creado_en  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE  public.comentarios        IS 'Comentarios en tickets. Cualquier usuario autenticado puede comentar (PRD §4).';
COMMENT ON COLUMN public.comentarios.cuerpo IS 'Requerido, máx. 2000 chars. Validado con CHECK constraint (PRD §3.2).';


-- ================================================================
-- ÍNDICES
-- ================================================================

-- Board principal (filtra archivados por defecto)
CREATE INDEX idx_tickets_estado
    ON public.tickets(estado)
    WHERE archivado = FALSE;

CREATE INDEX idx_tickets_prioridad
    ON public.tickets(prioridad)
    WHERE archivado = FALSE;

CREATE INDEX idx_tickets_asignado_a
    ON public.tickets(asignado_a)
    WHERE archivado = FALSE;

CREATE INDEX idx_tickets_fecha_vcto
    ON public.tickets(fecha_vcto)
    WHERE archivado = FALSE;

-- Tickets propios del usuario (filtros personales)
CREATE INDEX idx_tickets_creado_por
    ON public.tickets(creado_por);

-- Dashboard de métricas: tickets que transicionaron a 'listo' por mes (PRD §7)
CREATE INDEX idx_tickets_listo_por_mes
    ON public.tickets(actualizado_en)
    WHERE estado = 'listo';

-- Comentarios al abrir un ticket (orden cronológico)
CREATE INDEX idx_comentarios_ticket_fecha
    ON public.comentarios(ticket_id, creado_en ASC);


-- ================================================================
-- FUNCIÓN HELPER: ¿Es admin el usuario actualmente autenticado?
-- SECURITY DEFINER: se ejecuta con permisos del owner, no del caller.
-- ================================================================
CREATE OR REPLACE FUNCTION public.es_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1
        FROM   public.usuarios
        WHERE  id     = auth.uid()
          AND  rol    = 'admin'
          AND  activo = TRUE
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;


-- ================================================================
-- ROW LEVEL SECURITY — Habilitación
-- ================================================================
ALTER TABLE public.usuarios    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comentarios ENABLE ROW LEVEL SECURITY;


-- ================================================================
-- RLS POLICIES — USUARIOS (PRD §4)
-- ================================================================

-- Todos los usuarios activos son visibles para el equipo
-- (necesario para el selector "Asignar a...")
CREATE POLICY "pol_usuarios_ver_activos"
    ON public.usuarios FOR SELECT
    TO authenticated
    USING (activo = TRUE);

-- Admin ve todos (activos e inactivos)
CREATE POLICY "pol_usuarios_admin_ver_todos"
    ON public.usuarios FOR SELECT
    TO authenticated
    USING (public.es_admin());

-- Cada usuario actualiza su propio perfil (nombre, tema)
CREATE POLICY "pol_usuarios_actualizar_propio"
    ON public.usuarios FOR UPDATE
    TO authenticated
    USING    (id = auth.uid())
    WITH CHECK (id = auth.uid());

-- Solo admin crea usuarios y modifica cualquier perfil
CREATE POLICY "pol_usuarios_admin_insertar"
    ON public.usuarios FOR INSERT
    TO authenticated
    WITH CHECK (public.es_admin());

CREATE POLICY "pol_usuarios_admin_actualizar"
    ON public.usuarios FOR UPDATE
    TO authenticated
    USING (public.es_admin());


-- ================================================================
-- RLS POLICIES — TICKETS (PRD §4)
-- ================================================================

-- Todos los usuarios autenticados ven tickets NO archivados
CREATE POLICY "pol_tickets_ver_activos"
    ON public.tickets FOR SELECT
    TO authenticated
    USING (archivado = FALSE);

-- Cada user ve sus propios tickets archivados
CREATE POLICY "pol_tickets_ver_propios_archivados"
    ON public.tickets FOR SELECT
    TO authenticated
    USING (archivado = TRUE AND creado_por = auth.uid());

-- Admin ve absolutamente todos los tickets (activos + archivados)
CREATE POLICY "pol_tickets_admin_ver_todos"
    ON public.tickets FOR SELECT
    TO authenticated
    USING (public.es_admin());

-- Cualquier usuario autenticado puede crear tickets (propios)
CREATE POLICY "pol_tickets_crear"
    ON public.tickets FOR INSERT
    TO authenticated
    WITH CHECK (creado_por = auth.uid());

-- El creador O el asignado puede editar: título, descripción, estado,
-- prioridad, etiquetas, fecha_vcto, archivado (PRD §4 — asunción aprobada)
CREATE POLICY "pol_tickets_editar_propio_o_asignado"
    ON public.tickets FOR UPDATE
    TO authenticated
    USING (
        creado_por = auth.uid()
        OR asignado_a = auth.uid()
    )
    WITH CHECK (
        creado_por = auth.uid()
        OR asignado_a = auth.uid()
    );

-- Admin puede editar cualquier ticket (asignar, reasignar, desarchivar)
CREATE POLICY "pol_tickets_admin_editar"
    ON public.tickets FOR UPDATE
    TO authenticated
    USING (public.es_admin());

-- No existe DELETE físico en v1: solo soft-delete via UPDATE archivado = TRUE


-- ================================================================
-- RLS POLICIES — COMENTARIOS (PRD §4)
-- ================================================================

-- Todos los usuarios autenticados leen comentarios
CREATE POLICY "pol_comentarios_ver"
    ON public.comentarios FOR SELECT
    TO authenticated
    USING (TRUE);

-- Cualquier usuario autenticado puede comentar (autor_id = su propio id)
CREATE POLICY "pol_comentarios_crear"
    ON public.comentarios FOR INSERT
    TO authenticated
    WITH CHECK (autor_id = auth.uid());

-- Cada usuario edita sus propios comentarios
CREATE POLICY "pol_comentarios_editar_propio"
    ON public.comentarios FOR UPDATE
    TO authenticated
    USING    (autor_id = auth.uid())
    WITH CHECK (autor_id = auth.uid());

-- Cada usuario elimina sus propios comentarios
CREATE POLICY "pol_comentarios_eliminar_propio"
    ON public.comentarios FOR DELETE
    TO authenticated
    USING (autor_id = auth.uid());

-- Admin edita y elimina cualquier comentario
CREATE POLICY "pol_comentarios_admin_editar"
    ON public.comentarios FOR UPDATE
    TO authenticated
    USING (public.es_admin());

CREATE POLICY "pol_comentarios_admin_eliminar"
    ON public.comentarios FOR DELETE
    TO authenticated
    USING (public.es_admin());

-- ================================================================
-- Mini Jira — Seed Data (Mock Data para desarrollo)
-- Archivo: database/seed.sql
-- Ejecutar en: Supabase SQL Editor (con rol service_role)
-- IMPORTANTE: Ejecutar DESPUÉS de schema.sql (o init_db.sql)
-- ================================================================
-- Estrategia: Se insertan usuarios directamente en auth.users
-- (solo posible con service_role desde el SQL Editor de Supabase).
-- En producción, los usuarios se crean via Supabase Auth API.
-- ================================================================

BEGIN;

-- ── UUIDs fijos para entorno de desarrollo ───────────────────────
-- Usar UUIDs fijos permite referenciarlos en scripts de prueba y
-- facilita la depuración sin regenerar IDs en cada seed.

-- Usuarios
-- laura_id  = 'a1b2c3d4-0001-0001-0001-000000000001'
-- marcos_id = 'a1b2c3d4-0002-0002-0002-000000000002'
-- sofia_id  = 'a1b2c3d4-0003-0003-0003-000000000003'

-- Tickets
-- ticket_1 = 'b9e8f7a6-0001-0001-0001-100000000001'
-- ticket_2 = 'b9e8f7a6-0002-0002-0002-100000000002'
-- ticket_3 = 'b9e8f7a6-0003-0003-0003-100000000003'
-- ticket_4 = 'b9e8f7a6-0004-0004-0004-100000000004'
-- ticket_5 = 'b9e8f7a6-0005-0005-0005-100000000005'


-- ================================================================
-- PASO 1: Insertar en auth.users (requiere service_role)
-- Supabase gestiona el password_hash internamente.
-- Para desarrollo, se usa una contraseña de prueba genérica.
-- ================================================================
INSERT INTO auth.users (
    id,
    email,
    encrypted_password,
    email_confirmed_at,
    created_at,
    updated_at,
    raw_app_meta_data,
    raw_user_meta_data,
    aud,
    role
)
VALUES
    -- Laura García — Administradora / Product Owner
    (
        'a1b2c3d4-0001-0001-0001-000000000001',
        'laura.garcia@minijira.dev',
        crypt('Dev1234!', gen_salt('bf')),
        NOW(),
        NOW() - INTERVAL '30 days',
        NOW(),
        '{"provider": "email", "providers": ["email"]}',
        '{"nombre": "Laura García"}',
        'authenticated',
        'authenticated'
    ),
    -- Marcos Rodríguez — Tech Lead / Administrador
    (
        'a1b2c3d4-0002-0002-0002-000000000002',
        'marcos.rodriguez@minijira.dev',
        crypt('Dev1234!', gen_salt('bf')),
        NOW(),
        NOW() - INTERVAL '30 days',
        NOW(),
        '{"provider": "email", "providers": ["email"]}',
        '{"nombre": "Marcos Rodríguez"}',
        'authenticated',
        'authenticated'
    ),
    -- Sofía Martínez — Desarrolladora Junior / User
    (
        'a1b2c3d4-0003-0003-0003-000000000003',
        'sofia.martinez@minijira.dev',
        crypt('Dev1234!', gen_salt('bf')),
        NOW(),
        NOW() - INTERVAL '25 days',
        NOW(),
        '{"provider": "email", "providers": ["email"]}',
        '{"nombre": "Sofía Martínez"}',
        'authenticated',
        'authenticated'
    ),
    -- Usuario de prueba / Dummy
    (
        'a1b2c3d4-0004-0004-0004-000000000004',
        'test@test.com',
        crypt('123', gen_salt('bf')),
        NOW(),
        NOW(),
        NOW(),
        '{"provider": "email", "providers": ["email"]}',
        '{"nombre": "Test User"}',
        'authenticated',
        'authenticated'
    )
ON CONFLICT (id) DO NOTHING;


-- ================================================================
-- PASO 2: Insertar perfiles en public.usuarios
-- ================================================================
INSERT INTO public.usuarios (id, nombre, email, rol, tema, activo, creado_en)
VALUES
    (
        'a1b2c3d4-0001-0001-0001-000000000001',
        'Laura García',
        'laura.garcia@minijira.dev',
        'admin',
        'light',
        TRUE,
        NOW() - INTERVAL '30 days'
    ),
    (
        'a1b2c3d4-0002-0002-0002-000000000002',
        'Marcos Rodríguez',
        'marcos.rodriguez@minijira.dev',
        'admin',
        'dark',
        TRUE,
        NOW() - INTERVAL '30 days'
    ),
    (
        'a1b2c3d4-0003-0003-0003-000000000003',
        'Sofía Martínez',
        'sofia.martinez@minijira.dev',
        'user',
        'light',
        TRUE,
        NOW() - INTERVAL '25 days'
    ),
    (
        'a1b2c3d4-0004-0004-0004-000000000004',
        'Test User',
        'test@test.com',
        'user',
        'light',
        TRUE,
        NOW()
    )
ON CONFLICT (id) DO NOTHING;


-- ================================================================
-- PASO 3: Insertar tickets en distintos estados
-- ================================================================
INSERT INTO public.tickets (
    id,
    titulo,
    descripcion,
    estado,
    prioridad,
    creado_por,
    asignado_a,
    fecha_vcto,
    etiquetas,
    archivado,
    archivado_en,
    creado_en,
    actualizado_en,
    version
)
VALUES

    -- ── TICKET 1 — Por Hacer ─────────────────────────────────────
    (
        'b9e8f7a6-0001-0001-0001-100000000001',
        'Diseñar componente Board con columnas Kanban',
        'Implementar el tablero principal con las cuatro columnas: Por Hacer, En Progreso, Review y Listo. '
        'Debe soportar arrastrar y soltar (drag & drop) entre columnas usando react-beautiful-dnd o dnd-kit. '
        'Respetar el diseño estilo Apple definido en el PRD: blanco, limpio, sombras suaves.',
        'por_hacer',
        'alta',
        'a1b2c3d4-0001-0001-0001-000000000001',  -- creado por Laura
        'a1b2c3d4-0003-0003-0003-000000000003',  -- asignado a Sofía
        CURRENT_DATE + INTERVAL '5 days',
        ARRAY['frontend', 'ui', 'kanban'],
        FALSE,
        NULL,
        NOW() - INTERVAL '3 days',
        NOW() - INTERVAL '3 days',
        1
    ),

    -- ── TICKET 2 — Por Hacer ─────────────────────────────────────
    (
        'b9e8f7a6-0002-0002-0002-100000000002',
        'Implementar filtros del board por estado, prioridad y asignado',
        'Agregar barra de filtros encima del board que permita filtrar por: estado, prioridad, usuario asignado, '
        'etiqueta y rango de fechas de vencimiento. Los filtros deben combinarse (AND) y persistir en la URL '
        'para que puedan compartirse como enlace.',
        'por_hacer',
        'media',
        'a1b2c3d4-0001-0001-0001-000000000001',  -- creado por Laura
        NULL,                                      -- sin asignar aún
        CURRENT_DATE + INTERVAL '8 days',
        ARRAY['frontend', 'filtros'],
        FALSE,
        NULL,
        NOW() - INTERVAL '2 days',
        NOW() - INTERVAL '2 days',
        1
    ),

    -- ── TICKET 3 — En Progreso ───────────────────────────────────
    (
        'b9e8f7a6-0003-0003-0003-100000000003',
        'Configurar autenticación JWT con Supabase Auth',
        'Integrar Supabase Auth en el frontend React usando @supabase/auth-ui-react para el formulario de login. '
        'Configurar sesiones con duración de 8 horas según el PRD. Implementar redirección automática al board '
        'tras login exitoso y al login cuando el token expira. Guardar el tema del usuario en Zustand al iniciar sesión.',
        'en_progreso',
        'alta',
        'a1b2c3d4-0002-0002-0002-000000000002',  -- creado por Marcos
        'a1b2c3d4-0002-0002-0002-000000000002',  -- asignado a Marcos
        CURRENT_DATE + INTERVAL '2 days',
        ARRAY['backend', 'auth', 'seguridad'],
        FALSE,
        NULL,
        NOW() - INTERVAL '5 days',
        NOW() - INTERVAL '1 day',
        3
    ),

    -- ── TICKET 4 — Listo ─────────────────────────────────────────
    (
        'b9e8f7a6-0004-0004-0004-100000000004',
        'Definir RLS policies para la tabla tickets en Supabase',
        'Crear y documentar las Row Level Security policies para la tabla tickets siguiendo la matriz de permisos '
        'del PRD §4. Incluir: ver tickets activos (todos), ver archivados propios (user), editar propios o asignados, '
        'admin con acceso total. Centralizar lógica en función es_admin() con SECURITY DEFINER.',
        'listo',
        'alta',
        'a1b2c3d4-0002-0002-0002-000000000002',  -- creado por Marcos
        'a1b2c3d4-0002-0002-0002-000000000002',  -- asignado a Marcos
        CURRENT_DATE - INTERVAL '2 days',
        ARRAY['backend', 'seguridad', 'supabase', 'rls'],
        FALSE,
        NULL,
        NOW() - INTERVAL '10 days',
        NOW() - INTERVAL '2 days',
        5
    ),

    -- ── TICKET 5 — Listo ─────────────────────────────────────────
    (
        'b9e8f7a6-0005-0005-0005-100000000005',
        'Setup inicial del proyecto React con Vite y estructura de carpetas',
        'Inicializar el proyecto frontend con Vite + React 18 + TypeScript. Configurar: React Router 6 con rutas '
        'protegidas, Zustand para estado global (sesión + tema), CSS Modules con variables CSS para modo oscuro, '
        'estructura de carpetas (components/, pages/, hooks/, services/, store/). '
        'Commitear configuración base de ESLint y Prettier.',
        'listo',
        'alta',
        'a1b2c3d4-0002-0002-0002-000000000002',  -- creado por Marcos
        'a1b2c3d4-0003-0003-0003-000000000003',  -- asignado a Sofía
        CURRENT_DATE - INTERVAL '5 days',
        ARRAY['frontend', 'setup', 'vite'],
        FALSE,
        NULL,
        NOW() - INTERVAL '15 days',
        NOW() - INTERVAL '5 days',
        4
    );


-- ================================================================
-- PASO 4: Insertar comentarios realistas
-- ================================================================
INSERT INTO public.comentarios (id, ticket_id, autor_id, cuerpo, creado_en)
VALUES

    -- Comentarios en Ticket 3 (en_progreso — Auth con Supabase)
    (
        gen_random_uuid(),
        'b9e8f7a6-0003-0003-0003-100000000003',
        'a1b2c3d4-0001-0001-0001-000000000001',  -- Laura comenta
        'Marcos, ¿el refresh token se maneja automáticamente con el SDK de Supabase o necesitamos '
        'lógica adicional para las sesiones de 8h?',
        NOW() - INTERVAL '1 day 4 hours'
    ),
    (
        gen_random_uuid(),
        'b9e8f7a6-0003-0003-0003-100000000003',
        'a1b2c3d4-0002-0002-0002-000000000002',  -- Marcos responde
        'El SDK lo maneja automáticamente con onAuthStateChange(). Solo debemos configurar '
        'SUPABASE_AUTH_JWT_EXPIRY=28800 (8h en segundos) en las variables de entorno del proyecto. '
        'Lo tengo casi listo, pendiente de hacer las pruebas de expiración.',
        NOW() - INTERVAL '1 day 2 hours'
    ),

    -- Comentario en Ticket 4 (listo — RLS policies)
    (
        gen_random_uuid(),
        'b9e8f7a6-0004-0004-0004-100000000004',
        'a1b2c3d4-0001-0001-0001-000000000001',  -- Laura aprueba
        'Revisé las policies con Sofía. Todo correcto y alineado con la matriz de permisos del PRD. '
        'Marcando como Listo. Buen trabajo Marcos 🚀',
        NOW() - INTERVAL '2 days 1 hour'
    ),

    -- Comentario en Ticket 1 (por_hacer — Board Kanban)
    (
        gen_random_uuid(),
        'b9e8f7a6-0001-0001-0001-100000000001',
        'a1b2c3d4-0003-0003-0003-000000000003',  -- Sofía pregunta
        'Laura, para el drag & drop entre columnas, ¿usamos react-beautiful-dnd o @dnd-kit/core? '
        '@dnd-kit es más moderno y soporta accesibilidad nativa, pero react-beautiful-dnd tiene '
        'más ejemplos de tableros tipo Jira.',
        NOW() - INTERVAL '1 day'
    ),
    (
        gen_random_uuid(),
        'b9e8f7a6-0001-0001-0001-100000000001',
        'a1b2c3d4-0001-0001-0001-000000000001',  -- Laura decide
        'Usemos @dnd-kit/core. Está siendo mantenido activamente y la accesibilidad es importante. '
        'Marcos puede confirmar si tiene alguna objeción técnica.',
        NOW() - INTERVAL '22 hours'
    );


-- ================================================================
-- VERIFICACIÓN rápida del seed
-- ================================================================
DO $$
DECLARE
    n_usuarios    INTEGER;
    n_tickets     INTEGER;
    n_comentarios INTEGER;
BEGIN
    SELECT COUNT(*) INTO n_usuarios    FROM public.usuarios;
    SELECT COUNT(*) INTO n_tickets     FROM public.tickets;
    SELECT COUNT(*) INTO n_comentarios FROM public.comentarios;

    RAISE NOTICE '✅ Seed completado:';
    RAISE NOTICE '   → usuarios:    %', n_usuarios;
    RAISE NOTICE '   → tickets:     %', n_tickets;
    RAISE NOTICE '   → comentarios: %', n_comentarios;
END;
$$;

COMMIT;
