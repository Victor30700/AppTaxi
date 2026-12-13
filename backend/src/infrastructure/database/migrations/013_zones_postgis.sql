-- Migración 013: Zonas / Polígonos geográficos por sucursal con PostGIS

CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;

CREATE TABLE IF NOT EXISTS {{SCHEMA}}.zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES {{SCHEMA}}.branches(id) ON DELETE RESTRICT,
  name VARCHAR(120) NOT NULL,
  color VARCHAR(7) NOT NULL DEFAULT '#3B82F6',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  geom geometry(Polygon, 4326) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_zones_color_hex CHECK (color ~ '^#[0-9A-Fa-f]{6}$')
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_zones_branch_name
  ON {{SCHEMA}}.zones (branch_id, LOWER(TRIM(name)));

CREATE INDEX IF NOT EXISTS idx_zones_branch_active
  ON {{SCHEMA}}.zones (branch_id, is_active);

CREATE INDEX IF NOT EXISTS idx_zones_geom_gist
  ON {{SCHEMA}}.zones USING GIST (geom);
