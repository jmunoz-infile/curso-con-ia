#!/bin/bash
# seed.sh — Datos de desarrollo para Mini Jira (Supabase / PostgreSQL)
#
# Uso: ./scripts/seed.sh [--dry-run]
#
# Inserta exactamente: 3 usuarios, 5 tickets (estados variados).
#
# Nota sobre proyectos: el esquema actual (database-schema.yaml / init_db.sql)
# no tiene tabla `proyectos`. Los tickets se agrupan por etiqueta
# ('proyecto-alpha', 'proyecto-beta') hasta que se añada esa tabla.
#
# Nota sobre MCP: Claude puede usar el MCP de Supabase (execute_sql) para
# seeds interactivos desde la UI. Este script usa psql para ejecución
# autónoma en CI/CD o terminal. Requiere SUPABASE_DATABASE_URL en .env.
#
# Requisito: psql (postgres-client) instalado.
# Instalar en Debian/Ubuntu: sudo apt install postgresql-client

set -euo pipefail

# ── Rutas ─────────────────────────────────────────────────────────────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
ENV_FILE="$ROOT_DIR/backend/.env"

# ── Flag --dry-run ────────────────────────────────────────────────────────────
DRY_RUN=false
for arg in "$@"; do
  [[ "$arg" == "--dry-run" ]] && DRY_RUN=true
done

# ── Cargar .env ───────────────────────────────────────────────────────────────
if [[ ! -f "$ENV_FILE" ]]; then
  echo "ERROR: $ENV_FILE no existe." >&2
  echo "Ejecuta primero: cp backend/.env.example backend/.env" >&2
  exit 1
fi
set -a; source "$ENV_FILE"; set +a

if [[ -z "${SUPABASE_DATABASE_URL:-}" ]]; then
  echo "ERROR: SUPABASE_DATABASE_URL no está definida en $ENV_FILE" >&2
  echo "Descomenta y rellena la línea SUPABASE_DATABASE_URL en backend/.env" >&2
  echo "Formato: postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres" >&2
  exit 1
fi

if ! command -v psql &>/dev/null; then
  echo "ERROR: psql no encontrado. Instala con: sudo apt install postgresql-client" >&2
  exit 1
fi

# ─────────────────────────────────────────────────────────────────────────────
# SQL — UUIDs fijos para idempotencia (los mismos en seed y cleanup)
# ─────────────────────────────────────────────────────────────────────────────
# Usuarios
#   laura_id  = a1b2c3d4-0001-0001-0001-000000000001  (admin)
#   marcos_id = a1b2c3d4-0002-0002-0002-000000000002  (admin)
#   sofia_id  = a1b2c3d4-0003-0003-0003-000000000003  (user)
#
# Tickets
#   t1 = b9e8f7a6-0001-...  por_hacer / alta
#   t2 = b9e8f7a6-0002-...  por_hacer / media
#   t3 = b9e8f7a6-0003-...  en_progreso / alta
#   t4 = b9e8f7a6-0004-...  review / alta
#   t5 = b9e8f7a6-0005-...  listo / media

SQL=$(cat << 'SQL_BLOCK'
BEGIN;

-- ── Truncar solo registros seed (orden FK correcto) ──────────────────────────
DELETE FROM public.comentarios
  WHERE ticket_id IN (
    'b9e8f7a6-0001-0001-0001-100000000001',
    'b9e8f7a6-0002-0002-0002-100000000002',
    'b9e8f7a6-0003-0003-0003-100000000003',
    'b9e8f7a6-0004-0004-0004-100000000004',
    'b9e8f7a6-0005-0005-0005-100000000005'
  );

DELETE FROM public.tickets
  WHERE id IN (
    'b9e8f7a6-0001-0001-0001-100000000001',
    'b9e8f7a6-0002-0002-0002-100000000002',
    'b9e8f7a6-0003-0003-0003-100000000003',
    'b9e8f7a6-0004-0004-0004-100000000004',
    'b9e8f7a6-0005-0005-0005-100000000005'
  );

-- Eliminar de auth.users CASCADE a public.usuarios (ON DELETE CASCADE)
-- Requiere que los tickets ya estén borrados (RESTRICT en creado_por)
DELETE FROM auth.users
  WHERE id IN (
    'a1b2c3d4-0001-0001-0001-000000000001',
    'a1b2c3d4-0002-0002-0002-000000000002',
    'a1b2c3d4-0003-0003-0003-000000000003'
  );


-- ── PASO 1: auth.users (requiere conexión con service_role) ──────────────────
INSERT INTO auth.users (
  id, email, encrypted_password, email_confirmed_at,
  created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data, aud, role
) VALUES
  (
    'a1b2c3d4-0001-0001-0001-000000000001',
    'laura.garcia@minijira.dev',
    crypt('Dev1234!', gen_salt('bf')),
    NOW(), NOW() - INTERVAL '30 days', NOW(),
    '{"provider":"email","providers":["email"]}',
    '{"nombre":"Laura García"}',
    'authenticated', 'authenticated'
  ),
  (
    'a1b2c3d4-0002-0002-0002-000000000002',
    'marcos.rodriguez@minijira.dev',
    crypt('Dev1234!', gen_salt('bf')),
    NOW(), NOW() - INTERVAL '30 days', NOW(),
    '{"provider":"email","providers":["email"]}',
    '{"nombre":"Marcos Rodríguez"}',
    'authenticated', 'authenticated'
  ),
  (
    'a1b2c3d4-0003-0003-0003-000000000003',
    'sofia.martinez@minijira.dev',
    crypt('Dev1234!', gen_salt('bf')),
    NOW(), NOW() - INTERVAL '25 days', NOW(),
    '{"provider":"email","providers":["email"]}',
    '{"nombre":"Sofía Martínez"}',
    'authenticated', 'authenticated'
  )
ON CONFLICT (id) DO NOTHING;


-- ── PASO 2: public.usuarios (3 usuarios) ─────────────────────────────────────
INSERT INTO public.usuarios (id, nombre, email, rol, tema, activo, creado_en)
VALUES
  (
    'a1b2c3d4-0001-0001-0001-000000000001',
    'Laura García', 'laura.garcia@minijira.dev',
    'admin', 'light', TRUE, NOW() - INTERVAL '30 days'
  ),
  (
    'a1b2c3d4-0002-0002-0002-000000000002',
    'Marcos Rodríguez', 'marcos.rodriguez@minijira.dev',
    'admin', 'dark', TRUE, NOW() - INTERVAL '30 days'
  ),
  (
    'a1b2c3d4-0003-0003-0003-000000000003',
    'Sofía Martínez', 'sofia.martinez@minijira.dev',
    'user', 'light', TRUE, NOW() - INTERVAL '25 days'
  )
ON CONFLICT (id) DO NOTHING;


-- ── PASO 3: public.tickets (5 tickets, estados variados) ─────────────────────
-- Las etiquetas agrupan tickets por área ('proyecto-alpha' / 'proyecto-beta')
-- ya que el esquema v1 no tiene tabla `proyectos`.
INSERT INTO public.tickets (
  id, titulo, descripcion,
  estado, prioridad,
  creado_por, asignado_a,
  fecha_vcto, etiquetas,
  archivado, archivado_en,
  creado_en, actualizado_en, version
) VALUES
  -- T1 — por_hacer / alta
  (
    'b9e8f7a6-0001-0001-0001-100000000001',
    'Diseñar tablero Kanban con columnas drag & drop',
    'Board principal con @dnd-kit/core. Cuatro columnas: Por Hacer, En Progreso, Review, Listo. Estilo Apple.',
    'por_hacer', 'alta',
    'a1b2c3d4-0001-0001-0001-000000000001',
    'a1b2c3d4-0003-0003-0003-000000000003',
    CURRENT_DATE + INTERVAL '5 days',
    ARRAY['proyecto-alpha', 'frontend', 'kanban'],
    FALSE, NULL,
    NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days', 1
  ),
  -- T2 — por_hacer / media
  (
    'b9e8f7a6-0002-0002-0002-100000000002',
    'Implementar filtros del board por estado y prioridad',
    'Barra de filtros combinables (AND) que persistan en la URL como query params. Sin asignar aún.',
    'por_hacer', 'media',
    'a1b2c3d4-0001-0001-0001-000000000001',
    NULL,
    CURRENT_DATE + INTERVAL '8 days',
    ARRAY['proyecto-alpha', 'frontend', 'filtros'],
    FALSE, NULL,
    NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days', 1
  ),
  -- T3 — en_progreso / alta
  (
    'b9e8f7a6-0003-0003-0003-100000000003',
    'Configurar autenticación JWT con Supabase Auth',
    'JWT con TTL 8h. Refresh automático via onAuthStateChange(). Redirección al expirar.',
    'en_progreso', 'alta',
    'a1b2c3d4-0002-0002-0002-000000000002',
    'a1b2c3d4-0002-0002-0002-000000000002',
    CURRENT_DATE + INTERVAL '2 days',
    ARRAY['proyecto-alpha', 'backend', 'auth'],
    FALSE, NULL,
    NOW() - INTERVAL '5 days', NOW() - INTERVAL '1 day', 3
  ),
  -- T4 — review / alta
  (
    'b9e8f7a6-0004-0004-0004-100000000004',
    'Definir RLS policies para tabla tickets en Supabase',
    'Políticas Row Level Security según matriz PRD §4. Función es_admin() con SECURITY DEFINER.',
    'review', 'alta',
    'a1b2c3d4-0002-0002-0002-000000000002',
    'a1b2c3d4-0003-0003-0003-000000000003',
    CURRENT_DATE + INTERVAL '1 day',
    ARRAY['proyecto-beta', 'backend', 'seguridad', 'rls'],
    FALSE, NULL,
    NOW() - INTERVAL '7 days', NOW() - INTERVAL '1 day', 4
  ),
  -- T5 — listo / media
  (
    'b9e8f7a6-0005-0005-0005-100000000005',
    'Setup inicial del proyecto React con Vite + TypeScript',
    'Vite + React 19 + TypeScript. Router protegido, Zustand stores, estructura de carpetas canónica.',
    'listo', 'media',
    'a1b2c3d4-0002-0002-0002-000000000002',
    'a1b2c3d4-0003-0003-0003-000000000003',
    CURRENT_DATE - INTERVAL '5 days',
    ARRAY['proyecto-beta', 'frontend', 'setup'],
    FALSE, NULL,
    NOW() - INTERVAL '15 days', NOW() - INTERVAL '5 days', 2
  )
ON CONFLICT (id) DO NOTHING;


-- ── Verificación ──────────────────────────────────────────────────────────────
DO $$
DECLARE
  n_u INTEGER; n_t INTEGER;
BEGIN
  SELECT COUNT(*) INTO n_u FROM public.usuarios
    WHERE id IN (
      'a1b2c3d4-0001-0001-0001-000000000001',
      'a1b2c3d4-0002-0002-0002-000000000002',
      'a1b2c3d4-0003-0003-0003-000000000003'
    );
  SELECT COUNT(*) INTO n_t FROM public.tickets
    WHERE id IN (
      'b9e8f7a6-0001-0001-0001-100000000001',
      'b9e8f7a6-0002-0002-0002-100000000002',
      'b9e8f7a6-0003-0003-0003-100000000003',
      'b9e8f7a6-0004-0004-0004-100000000004',
      'b9e8f7a6-0005-0005-0005-100000000005'
    );
  RAISE NOTICE 'Seed OK — usuarios: %, tickets: % (por_hacer:2, en_progreso:1, review:1, listo:1)', n_u, n_t;
END;
$$;

COMMIT;
SQL_BLOCK
)

if $DRY_RUN; then
  echo "=== DRY RUN — SQL que se ejecutaría (sin cambios en BD) ==="
  echo ""
  echo "$SQL"
  echo ""
  echo "=== Fin DRY RUN ==="
  exit 0
fi

echo "Ejecutando seed en Supabase ..."
psql "$SUPABASE_DATABASE_URL" --no-psqlrc -v ON_ERROR_STOP=1 <<< "$SQL"
echo "Seed completado exitosamente."
