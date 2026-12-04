-- Migración 005: Índices de paginación por cursor (keyset) y búsqueda rápida por placa en vehículos

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Paginación por cursor (ORDER BY created_at DESC, id DESC)
CREATE INDEX IF NOT EXISTS idx_vehicles_branch_created_cursor
  ON {{SCHEMA}}.vehicles (branch_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_vehicles_created_cursor
  ON {{SCHEMA}}.vehicles (created_at DESC, id DESC);

-- Búsqueda rápida únicamente por placa (ILIKE '%texto%')
CREATE INDEX IF NOT EXISTS idx_vehicles_plate_trgm
  ON {{SCHEMA}}.vehicles
  USING gin (plate gin_trgm_ops);
