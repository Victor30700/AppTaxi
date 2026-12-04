-- Migración 004: Índices de paginación por cursor (keyset) y búsqueda rápida por nombre/CI/celular
-- Mantiene intacto el esquema public y optimiza consultas ILIKE y paginación en {{SCHEMA}}.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Paginación por cursor (ORDER BY created_at DESC, user_id DESC)
CREATE INDEX IF NOT EXISTS idx_driver_profiles_branch_created_cursor
  ON {{SCHEMA}}.driver_profiles (branch_id, created_at DESC, user_id DESC);

CREATE INDEX IF NOT EXISTS idx_driver_profiles_created_cursor
  ON {{SCHEMA}}.driver_profiles (created_at DESC, user_id DESC);

-- Búsqueda rápida por nombre completo, celular y número de CI (ILIKE '%texto%')
CREATE INDEX IF NOT EXISTS idx_users_fullname_trgm
  ON {{SCHEMA}}.users
  USING gin ((first_name || ' ' || last_name) gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_users_phone_trgm
  ON {{SCHEMA}}.users
  USING gin (phone gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_driver_profiles_ci_number_trgm
  ON {{SCHEMA}}.driver_profiles
  USING gin (ci_number gin_trgm_ops);
