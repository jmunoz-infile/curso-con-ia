# DB-FINDINGS — Mini Jira

Hallazgos de seguridad y configuración detectados durante la creación del esquema en Supabase.
Fecha: 2026-06-24

---

## FINDING-01: Row Level Security (RLS) deshabilitado

**Prioridad:** Crítica  
**Estado:** Pendiente  
**Tablas afectadas:** `public.usuarios`, `public.tickets`, `public.comentarios`

### Descripción

Las tres tablas del esquema fueron creadas sin Row Level Security habilitado. En Supabase, cualquier cliente que posea la `anon key` o la `service_role key` puede leer o modificar **todos los registros** sin restricción.

### Riesgo

- Un usuario autenticado puede leer el `password_hash` de otros usuarios vía REST.
- Un usuario puede modificar o eliminar tickets y comentarios ajenos.
- La `anon key` (expuesta en el frontend) tendría acceso total a la base de datos.

### Remediación

Habilitar RLS en las tres tablas **junto con** las políticas correspondientes. No habilitar RLS sin políticas: bloquea todo acceso, incluido el legítimo.

```sql
-- Paso 1: habilitar RLS
ALTER TABLE public.usuarios    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comentarios ENABLE ROW LEVEL SECURITY;
```

Las políticas deben definirse según el modelo de permisos del proyecto (ver `backend/api-contract.md`):

- **usuarios**: solo admin puede leer la lista completa; un user solo lee su propio registro.
- **tickets**: todos los usuarios autenticados pueden leer tickets no archivados; solo el creador o admin puede modificar.
- **comentarios**: todos los usuarios autenticados pueden leer; solo el autor o admin puede eliminar.

### Referencias

- [Supabase — Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- `backend/database-schema.yaml` — sección `notas_de_negocio` de cada tabla
