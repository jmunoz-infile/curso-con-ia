#!/bin/bash
# setup-dev.sh — Configura el entorno de desarrollo de Mini Jira
#
# Uso: ./scripts/setup-dev.sh [--dry-run]
#
# Pasos:
#   1. Instala dependencias con pnpm (backend y frontend)
#   2. Crea backend/.env desde .env.example si no existe
#   3. Aplica el esquema SQL en Supabase (vía psql con SUPABASE_DATABASE_URL)
#   4. Confirma que la BD responde
#
# Nota sobre migraciones: este proyecto usa Supabase directamente (no Drizzle).
# El esquema vive en frontend/docs/init_db.sql. Si en el futuro se migra a
# drizzle-kit, reemplaza el paso 3 por: npx drizzle-kit migrate
#
# Requisitos:
#   - pnpm instalado: npm install -g pnpm
#   - psql instalado: sudo apt install postgresql-client
#   - Node.js >= 20

set -euo pipefail

# ── Rutas ─────────────────────────────────────────────────────────────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
ENV_EXAMPLE="$BACKEND_DIR/.env.example"
ENV_FILE="$BACKEND_DIR/.env"
SCHEMA_SQL="$ROOT_DIR/frontend/docs/init_db.sql"

# ── Flag --dry-run ────────────────────────────────────────────────────────────
DRY_RUN=false
for arg in "$@"; do
  [[ "$arg" == "--dry-run" ]] && DRY_RUN=true
done

# ── Helpers ───────────────────────────────────────────────────────────────────
step() { echo ""; echo "── $1 ──────────────────────────────────"; }
run()  {
  if $DRY_RUN; then
    echo "[DRY RUN] $*"
  else
    eval "$*"
  fi
}

echo "Mini Jira — Setup de entorno de desarrollo"
$DRY_RUN && echo "(modo DRY RUN: no se realizan cambios)"

# ── Verificar dependencias del sistema ────────────────────────────────────────
step "Verificando dependencias del sistema"

if ! command -v node &>/dev/null; then
  echo "ERROR: Node.js no encontrado. Instala v20 LTS desde https://nodejs.org" >&2
  exit 1
fi
NODE_VER=$(node --version)
echo "  Node.js: $NODE_VER"

if ! command -v pnpm &>/dev/null; then
  echo "pnpm no encontrado. Instalando globalmente..."
  run "npm install -g pnpm"
fi
PNPM_VER=$(pnpm --version 2>/dev/null || echo "pendiente")
echo "  pnpm: $PNPM_VER"

if ! command -v psql &>/dev/null; then
  echo "AVISO: psql no encontrado — el paso de migraciones se omitirá." >&2
  echo "       Instala con: sudo apt install postgresql-client" >&2
  PSQL_AVAILABLE=false
else
  echo "  psql: $(psql --version)"
  PSQL_AVAILABLE=true
fi

# ── Paso 1: Instalar dependencias ─────────────────────────────────────────────
step "1/4  Instalando dependencias (pnpm)"

if [[ -d "$BACKEND_DIR" ]]; then
  echo "  backend/"
  run "pnpm install --dir '$BACKEND_DIR'"
else
  echo "AVISO: directorio backend/ no encontrado, omitiendo."
fi

if [[ -d "$FRONTEND_DIR" ]]; then
  echo "  frontend/"
  run "pnpm install --dir '$FRONTEND_DIR'"
else
  echo "AVISO: directorio frontend/ no encontrado, omitiendo."
fi

# ── Paso 2: Crear .env si no existe ──────────────────────────────────────────
step "2/4  Configurando variables de entorno"

if [[ ! -f "$ENV_FILE" ]]; then
  if [[ ! -f "$ENV_EXAMPLE" ]]; then
    echo "ERROR: no se encontró $ENV_EXAMPLE" >&2
    exit 1
  fi
  echo "  Creando $ENV_FILE desde .env.example ..."
  run "cp '$ENV_EXAMPLE' '$ENV_FILE'"
  echo "  IMPORTANTE: edita $ENV_FILE y rellena:"
  echo "    - SUPABASE_URL"
  echo "    - SUPABASE_SERVICE_ROLE_KEY"
  echo "    - JWT_SECRET  (>= 32 caracteres aleatorios)"
  echo "    - SUPABASE_DATABASE_URL  (descomenta la línea para migraciones/seed)"
else
  echo "  $ENV_FILE ya existe — no se sobreescribe."
fi

# ── Paso 3: Aplicar esquema SQL ──────────────────────────────────────────────
step "3/4  Aplicando esquema (migración SQL)"

if ! $PSQL_AVAILABLE; then
  echo "  OMITIDO — psql no disponible."
  echo "  Para aplicar el esquema manualmente:"
  echo "    1. Abre el SQL Editor de Supabase (dashboard)"
  echo "    2. Ejecuta el contenido de: frontend/docs/init_db.sql"
  echo "  Alternativa con supabase CLI:"
  echo "    supabase db push --db-url \"\$SUPABASE_DATABASE_URL\""
elif [[ ! -f "$SCHEMA_SQL" ]]; then
  echo "  OMITIDO — $SCHEMA_SQL no encontrado."
else
  # Cargar .env para obtener DATABASE_URL
  if [[ -f "$ENV_FILE" ]]; then
    set -a; source "$ENV_FILE"; set +a
  fi

  if [[ -z "${SUPABASE_DATABASE_URL:-}" ]]; then
    echo "  OMITIDO — SUPABASE_DATABASE_URL no definida en .env"
    echo "  Descomenta y rellena la línea SUPABASE_DATABASE_URL en backend/.env"
    echo "  Luego vuelve a ejecutar este script o aplica el esquema manualmente."
  else
    echo "  Aplicando $SCHEMA_SQL ..."
    # init_db.sql incluye CREATE TABLE IF NOT EXISTS (idempotente para tablas)
    # pero puede fallar si los ENUMs o políticas ya existen; en ese caso es seguro ignorar.
    if $DRY_RUN; then
      echo "[DRY RUN] psql \"\$SUPABASE_DATABASE_URL\" -f '$SCHEMA_SQL'"
    else
      psql "$SUPABASE_DATABASE_URL" \
        --no-psqlrc \
        -v ON_ERROR_STOP=0 \
        -f "$SCHEMA_SQL" \
        2>&1 | grep -v "^$" || true
      echo "  Esquema aplicado (los avisos de 'ya existe' son normales)."
    fi
  fi
fi

# ── Paso 4: Health check de la BD ────────────────────────────────────────────
step "4/4  Verificando conectividad con la base de datos"

if ! $PSQL_AVAILABLE || [[ -z "${SUPABASE_DATABASE_URL:-}" ]]; then
  echo "  OMITIDO — psql o SUPABASE_DATABASE_URL no disponibles."
else
  if $DRY_RUN; then
    echo "[DRY RUN] psql \"\$SUPABASE_DATABASE_URL\" -c 'SELECT NOW() AS db_time;'"
  else
    DB_TIME=$(psql "$SUPABASE_DATABASE_URL" --no-psqlrc -t -c "SELECT NOW();" 2>/dev/null | tr -d ' ')
    if [[ -n "$DB_TIME" ]]; then
      echo "  BD responde OK — hora de servidor: $DB_TIME"
    else
      echo "ERROR: la BD no responde. Revisa SUPABASE_DATABASE_URL y credenciales." >&2
      exit 1
    fi

    # Verificar tablas esperadas
    TABLES=$(psql "$SUPABASE_DATABASE_URL" --no-psqlrc -t -c \
      "SELECT COUNT(*) FROM information_schema.tables
       WHERE table_schema = 'public'
         AND table_name IN ('usuarios','tickets','comentarios');" 2>/dev/null | tr -d ' ')
    echo "  Tablas del esquema Mini Jira encontradas: $TABLES / 3"
    if [[ "$TABLES" != "3" ]]; then
      echo "  AVISO: faltan tablas. Ejecuta el esquema (paso 3) o revisa init_db.sql."
    fi
  fi
fi

echo ""
echo "Setup completado."
if ! $DRY_RUN; then
  echo ""
  echo "Próximos pasos:"
  echo "  1. Edita backend/.env con tus credenciales de Supabase"
  echo "  2. ./scripts/seed.sh         # Inserta datos de desarrollo"
  echo "  3. pnpm --dir backend dev    # Inicia API en :3001"
  echo "  4. pnpm --dir frontend dev   # Inicia frontend en :5173"
fi
