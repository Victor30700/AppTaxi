-- Migración 002: Catálogo global de Marcas/Modelos y tabla de Vehículos por sucursal

CREATE TYPE {{SCHEMA}}.vehicle_status AS ENUM (
  'ACTIVE',
  'INACTIVE',
  'MAINTENANCE'
);

CREATE TABLE IF NOT EXISTS {{SCHEMA}}.vehicle_brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_vehicle_brands_name
  ON {{SCHEMA}}.vehicle_brands (LOWER(TRIM(name)));

CREATE TRIGGER trg_vehicle_brands_updated_at
  BEFORE UPDATE ON {{SCHEMA}}.vehicle_brands
  FOR EACH ROW
  EXECUTE FUNCTION {{SCHEMA}}.set_updated_at();

CREATE TABLE IF NOT EXISTS {{SCHEMA}}.vehicle_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES {{SCHEMA}}.vehicle_brands(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vehicle_models_brand_id
  ON {{SCHEMA}}.vehicle_models (brand_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_vehicle_models_brand_name
  ON {{SCHEMA}}.vehicle_models (brand_id, LOWER(TRIM(name)));

CREATE TRIGGER trg_vehicle_models_updated_at
  BEFORE UPDATE ON {{SCHEMA}}.vehicle_models
  FOR EACH ROW
  EXECUTE FUNCTION {{SCHEMA}}.set_updated_at();

CREATE TABLE IF NOT EXISTS {{SCHEMA}}.vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES {{SCHEMA}}.branches(id) ON DELETE RESTRICT,
  brand_id UUID NOT NULL REFERENCES {{SCHEMA}}.vehicle_brands(id) ON DELETE RESTRICT,
  model_id UUID NOT NULL REFERENCES {{SCHEMA}}.vehicle_models(id) ON DELETE RESTRICT,
  plate TEXT NOT NULL,
  year SMALLINT NOT NULL CHECK (year >= 1950 AND year <= 2100),
  color TEXT NOT NULL,
  photo_url TEXT NULL,
  status {{SCHEMA}}.vehicle_status NOT NULL DEFAULT 'ACTIVE',
  is_assigned BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_vehicles_plate_normalized
  ON {{SCHEMA}}.vehicles (REGEXP_REPLACE(UPPER(plate), '[^A-Z0-9]', '', 'g'));

CREATE INDEX IF NOT EXISTS idx_vehicles_branch_id
  ON {{SCHEMA}}.vehicles (branch_id);

CREATE INDEX IF NOT EXISTS idx_vehicles_brand_id
  ON {{SCHEMA}}.vehicles (brand_id);

CREATE INDEX IF NOT EXISTS idx_vehicles_model_id
  ON {{SCHEMA}}.vehicles (model_id);

-- Índice parcial para listar rápido vehículos disponibles al emparejar conductor/móvil
CREATE INDEX IF NOT EXISTS idx_vehicles_branch_available
  ON {{SCHEMA}}.vehicles (branch_id, created_at DESC)
  WHERE status = 'ACTIVE' AND is_assigned = FALSE;

CREATE TRIGGER trg_vehicles_updated_at
  BEFORE UPDATE ON {{SCHEMA}}.vehicles
  FOR EACH ROW
  EXECUTE FUNCTION {{SCHEMA}}.set_updated_at();
