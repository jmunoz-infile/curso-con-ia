#!/bin/bash
# cleanup.sh — Elimina datos de test y archivos temporales de Mini Jira
#
# Uso: ./scripts/cleanup.sh [--dry-run]
#
# Acciones:
#   1. Trunca solo los registros seed en public.comentarios, public.tickets,
#      public.usuarios y auth.users (por UUID fijo — no toca datos reales)
#   2. Borra archivos en tmp/ si el directorio existe
#
# Orden FK correcto para DELETE:
#   public.comentarios  (FK → tickets)
#   public.tickets      (FK → usuarios / RESTRICT en creado_por)
#   auth.users          (CASCADE → public.usuarios)
#
# Idempotente: si los registros no existen, los DELETE no fallan.

set -euo pipefail

# ── Rutas ─────────────────────────────────────────────────────────────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
ENV_FILE="$ROOT_DIR/backend/.env"
TMP_DIR="$ROOT_DIR/tmp"

# ── Flag --dry-run ────────────────────────────────────────────────────────────
DRY_RUN=false
for arg in "$@"; do
  [[ "$arg" == "--dry-run" ]] && DRY_RUN=true
done

# ── Cargar .env ───────────────────────────────────────────────────────────────
if [[ ! -f "$ENV_FILE" ]]; then
  echo "ERROR: $ENV_FILE no existe. Ejecuta primero setup-dev.sh" >&2
  exit 1
fi
set -a; source "$ENV_FILE"; set +a

if [[ -z "${SUPABASE_DATABASE_URL:-}" ]]; then
  echo "ERROR: SUPABASE_DATABASE_URL no definida en $ENV_FILE" >&2
  exit 1
fi

if ! command -v psql &>/dev/null; then
  echo "ERROR: psql no encontrado. Instala con: sudo apt install postgresql-client" >&2
  exit 1
fi

echo "Mini Jira — Cleanup de datos de test"
$DRY_RUN && echo "(modo DRY RUN: no se realizan cambios)"

# ─────────────────────────────────────────────────────────────────────────────
# SQL de limpieza — solo elimina los UUIDs del seed (idempotente)
# ─────────────────────────────────────────────────────────────────────────────
CLEANUP_SQL=$(cat << 'SQL_BLOCK'
BEGIN;

-- 1. Comentarios que pertenecen a los tickets seed
DELETE FROM public.comentarios
  WHERE ticket_id IN (
    'b9e8f7a6-0001-0001-0001-100000000001',
    'b9e8f7a6-0002-0002-0002-100000000002',
    'b9e8f7a6-0003-0003-0003-100000000003',
    'b9e8f7a6-0004-0004-0004-100000000004',
    'b9e8f7a6-0005-0005-0005-100000000005'
  );

-- 2. Tickets seed (antes de borrar usuarios por la FK RESTRICT en creado_por)
DELETE FROM public.tickets
  WHERE id IN (
    'b9e8f7a6-0001-0001-0001-100000000001',
    'b9e8f7a6-0002-0002-0002-100000000002',
    'b9e8f7a6-0003-0003-0003-100000000003',
    'b9e8f7a6-0004-0004-0004-100000000004',
    'b9e8f7a6-0005-0005-0005-100000000005'
  );

-- 3. auth.users (ON DELETE CASCADE elimina también public.usuarios)
DELETE FROM auth.users
  WHERE id IN (
    'a1b2c3d4-0001-0001-0001-000000000001',
    'a1b2c3d4-0002-0002-0002-000000000002',
    'a1b2c3d4-0003-0003-0003-000000000003'
  );

-- Verificación
DO $$
DECLARE
  n_u INTEGER; n_t INTEGER; n_c INTEGER;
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
  SELECT COUNT(*) INTO n_c FROM public.comentarios
    WHERE ticket_id IN (
      'b9e8f7a6-0001-0001-0001-100000000001',
      'b9e8f7a6-0005-0005-0005-100000000005'
    );
  RAISE NOTICE 'Cleanup OK — registros restantes: usuarios=%, tickets=%, comentarios=%', n_u, n_t, n_c;
END;
$$;

COMMIT;
SQL_BLOCK
)

# ── Paso 1: Truncar tablas de test ────────────────────────────────────────────
echo ""
echo "── 1/2  Truncando tablas de test (comentarios → tickets → usuarios) ──"

if $DRY_RUN; then
  echo "[DRY RUN] psql \"\$SUPABASE_DATABASE_URL\" <<< CLEANUP_SQL"
  echo ""
  echo "$CLEANUP_SQL"
else
  psql "$SUPABASE_DATABASE_URL" --no-psqlrc -v ON_ERROR_STOP=1 <<< "$CLEANUP_SQL"
fi

# ── Paso 2: Limpiar tmp/ ──────────────────────────────────────────────────────
echo ""
echo "── 2/2  Limpiando tmp/ ──"

if [[ -d "$TMP_DIR" ]]; then
  TMP_COUNT=$(find "$TMP_DIR" -maxdepth 1 -type f | wc -l | tr -d ' ')
  if [[ "$TMP_COUNT" -gt 0 ]]; then
    echo "  Encontrados $TMP_COUNT archivos en $TMP_DIR"
    if $DRY_RUN; then
      echo "[DRY RUN] find '$TMP_DIR' -maxdepth 1 -type f -delete"
      find "$TMP_DIR" -maxdepth 1 -type f | sed 's/^/  rm: /'
    else
      find "$TMP_DIR" -maxdepth 1 -type f -delete
      echo "  Archivos eliminados."
    fi
  else
    echo "  tmp/ ya está vacío."
  fi
else
  echo "  tmp/ no existe — nada que limpiar."
fi

echo ""
if $DRY_RUN; then
  echo "Cleanup DRY RUN completado. No se realizó ningún cambio."
else
  echo "Cleanup completado."
fi
