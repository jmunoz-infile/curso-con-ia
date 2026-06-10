-- =============================================================
-- Mini Jira — Schema PostgreSQL para Supabase
-- =============================================================

-- -------------------------------------------------------
-- EXTENSIONES
-- -------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pg_trgm; -- búsqueda de texto libre

-- -------------------------------------------------------
-- ENUMS
-- -------------------------------------------------------
CREATE TYPE user_role       AS ENUM ('admin', 'usuario');
CREATE TYPE ticket_status   AS ENUM ('por_hacer', 'en_progreso', 'en_revision', 'listo');
CREATE TYPE ticket_priority AS ENUM ('baja', 'media', 'alta');

-- -------------------------------------------------------
-- TABLAS
-- -------------------------------------------------------

-- USERS (extiende auth.users de Supabase)
CREATE TABLE users (
    id                    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name                  TEXT        NOT NULL,
    email                 TEXT        NOT NULL UNIQUE,
    role                  user_role   NOT NULL DEFAULT 'usuario',
    notifications_enabled BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- TAGS
CREATE TABLE tags (
    id         SERIAL      PRIMARY KEY,
    name       TEXT        NOT NULL UNIQUE,
    color      TEXT        NOT NULL DEFAULT '#6366f1',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- TICKETS
CREATE TABLE tickets (
    id          SERIAL          PRIMARY KEY,
    title       TEXT            NOT NULL CHECK (char_length(title) <= 120),
    description TEXT,
    status      ticket_status   NOT NULL DEFAULT 'por_hacer',
    priority    ticket_priority NOT NULL DEFAULT 'media',
    version     INTEGER         NOT NULL DEFAULT 1,
    created_by  UUID            NOT NULL REFERENCES users(id),
    assigned_to UUID            REFERENCES users(id),
    created_at  TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    archived_at TIMESTAMPTZ
);

-- TICKET_TAGS (tabla de unión M:N)
CREATE TABLE ticket_tags (
    ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    tag_id    INTEGER NOT NULL REFERENCES tags(id)    ON DELETE CASCADE,
    PRIMARY KEY (ticket_id, tag_id)
);

-- COMMENTS
CREATE TABLE comments (
    id         SERIAL      PRIMARY KEY,
    ticket_id  INTEGER     NOT NULL REFERENCES tickets(id)  ON DELETE CASCADE,
    author_id  UUID        NOT NULL REFERENCES users(id),
    body       TEXT        NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    edited_at  TIMESTAMPTZ
);

-- MENTIONS
CREATE TABLE mentions (
    id         SERIAL  PRIMARY KEY,
    comment_id INTEGER NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
    user_id    UUID    NOT NULL REFERENCES users(id)    ON DELETE CASCADE,
    UNIQUE (comment_id, user_id)
);

-- -------------------------------------------------------
-- ÍNDICES
-- -------------------------------------------------------
CREATE INDEX idx_tickets_status      ON tickets(status);
CREATE INDEX idx_tickets_created_by  ON tickets(created_by);
CREATE INDEX idx_tickets_assigned_to ON tickets(assigned_to);
CREATE INDEX idx_tickets_archived_at ON tickets(archived_at);
CREATE INDEX idx_tickets_created_at  ON tickets(created_at);
CREATE INDEX idx_comments_ticket_id  ON comments(ticket_id);
CREATE INDEX idx_mentions_user_id    ON mentions(user_id);

-- Índice GIN para búsqueda de texto libre en título y descripción
CREATE INDEX idx_tickets_fts ON tickets
    USING GIN (to_tsvector('spanish', title || ' ' || COALESCE(description, '')));

-- -------------------------------------------------------
-- TRIGGER: updated_at automático en tickets
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tickets_updated_at
    BEFORE UPDATE ON tickets
    FOR EACH ROW
    EXECUTE FUNCTION fn_set_updated_at();

-- -------------------------------------------------------
-- ROW LEVEL SECURITY
-- -------------------------------------------------------
ALTER TABLE users       ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags        ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets     ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments    ENABLE ROW LEVEL SECURITY;
ALTER TABLE mentions    ENABLE ROW LEVEL SECURITY;

-- Helper: comprueba si el usuario activo es admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ── USERS ──────────────────────────────────────────────
-- Cualquier usuario autenticado puede ver el listado (necesario para asignaciones y @menciones)
CREATE POLICY "users: select authenticated" ON users
    FOR SELECT USING (auth.uid() IS NOT NULL);

-- Cada usuario puede actualizar solo su propio perfil
CREATE POLICY "users: update own" ON users
    FOR UPDATE USING (auth.uid() = id);

-- Solo admins pueden crear o desactivar cuentas
CREATE POLICY "users: admin full access" ON users
    FOR ALL USING (is_admin());

-- ── TAGS ───────────────────────────────────────────────
-- Todos ven las etiquetas
CREATE POLICY "tags: select authenticated" ON tags
    FOR SELECT USING (auth.uid() IS NOT NULL);

-- Solo admin gestiona el catálogo de etiquetas
CREATE POLICY "tags: admin write" ON tags
    FOR ALL USING (is_admin());

-- ── TICKETS ────────────────────────────────────────────
-- Todos los autenticados ven tickets activos
CREATE POLICY "tickets: select active" ON tickets
    FOR SELECT USING (auth.uid() IS NOT NULL AND archived_at IS NULL);

-- Archivados visibles solo con filtro explícito (la app filtra; la policy permite el acceso)
CREATE POLICY "tickets: select archived" ON tickets
    FOR SELECT USING (auth.uid() IS NOT NULL AND archived_at IS NOT NULL);

-- Cualquier autenticado puede crear tickets (created_by = su propio id)
CREATE POLICY "tickets: insert own" ON tickets
    FOR INSERT WITH CHECK (auth.uid() = created_by);

-- El creador o un admin puede editar
CREATE POLICY "tickets: update creator or admin" ON tickets
    FOR UPDATE USING (
        auth.uid() = created_by OR is_admin()
    );

-- Solo admin puede eliminar (hard delete; el archivado es un UPDATE)
CREATE POLICY "tickets: delete admin only" ON tickets
    FOR DELETE USING (is_admin());

-- ── TICKET_TAGS ────────────────────────────────────────
CREATE POLICY "ticket_tags: select authenticated" ON ticket_tags
    FOR SELECT USING (auth.uid() IS NOT NULL);

-- El creador del ticket o admin puede asociar/desasociar etiquetas
CREATE POLICY "ticket_tags: write creator or admin" ON ticket_tags
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM tickets t
            WHERE t.id = ticket_id
              AND (t.created_by = auth.uid() OR is_admin())
        )
    );

-- ── COMMENTS ───────────────────────────────────────────
-- Todos los autenticados pueden leer comentarios
CREATE POLICY "comments: select authenticated" ON comments
    FOR SELECT USING (auth.uid() IS NOT NULL);

-- Cualquier autenticado puede comentar (author_id = su propio id)
CREATE POLICY "comments: insert own" ON comments
    FOR INSERT WITH CHECK (auth.uid() = author_id);

-- Solo el autor puede editar su comentario
CREATE POLICY "comments: update own" ON comments
    FOR UPDATE USING (auth.uid() = author_id);

-- El autor o un admin puede borrar comentarios
CREATE POLICY "comments: delete author or admin" ON comments
    FOR DELETE USING (
        auth.uid() = author_id OR is_admin()
    );

-- ── MENTIONS ───────────────────────────────────────────
CREATE POLICY "mentions: select authenticated" ON mentions
    FOR SELECT USING (auth.uid() IS NOT NULL);

-- Solo el autor del comentario puede crear menciones
CREATE POLICY "mentions: insert via own comment" ON mentions
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM comments c
            WHERE c.id = comment_id AND c.author_id = auth.uid()
        )
    );
