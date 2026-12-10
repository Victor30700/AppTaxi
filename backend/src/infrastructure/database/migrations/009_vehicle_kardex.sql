-- Migración 009: Vehículo principal en mobile_units + Kardex de Vehículos (TAXI-1)

-- 1. Agregar primary_vehicle_id a mobile_units con backfill para registros existentes
ALTER TABLE {{SCHEMA}}.mobile_units
  ADD COLUMN IF NOT EXISTS primary_vehicle_id UUID REFERENCES {{SCHEMA}}.vehicles(id) ON DELETE RESTRICT;

UPDATE {{SCHEMA}}.mobile_units
  SET primary_vehicle_id = vehicle_id
  WHERE primary_vehicle_id IS NULL;

ALTER TABLE {{SCHEMA}}.mobile_units
  ALTER COLUMN primary_vehicle_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mobile_units_primary_vehicle
  ON {{SCHEMA}}.mobile_units (primary_vehicle_id);

-- 2. Enum de tipos de movimiento del Kardex de Vehículos
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    INNER JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'vehicle_kardex_type'
      AND n.nspname = '{{SCHEMA}}'
  ) THEN
    CREATE TYPE {{SCHEMA}}.vehicle_kardex_type AS ENUM (
      'ENTRY',
      'EXIT',
      'SWAP',
      'TEMP_REPLACEMENT',
      'RETURN_TO_PRIMARY',
      'MOBILE_NUMBER_CHANGE'
    );
  END IF;
END
$$;

-- 3. Tabla de auditoría / Kardex de Vehículos
CREATE TABLE IF NOT EXISTS {{SCHEMA}}.vehicle_kardex (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES {{SCHEMA}}.branches(id) ON DELETE RESTRICT,
  mobile_unit_id UUID NOT NULL REFERENCES {{SCHEMA}}.mobile_units(id) ON DELETE RESTRICT,
  mobile_number VARCHAR(20) NOT NULL,
  previous_mobile_number VARCHAR(20) NULL,
  movement_type {{SCHEMA}}.vehicle_kardex_type NOT NULL,
  primary_vehicle_id UUID NOT NULL REFERENCES {{SCHEMA}}.vehicles(id) ON DELETE RESTRICT,
  outgoing_vehicle_id UUID NULL REFERENCES {{SCHEMA}}.vehicles(id) ON DELETE RESTRICT,
  incoming_vehicle_id UUID NULL REFERENCES {{SCHEMA}}.vehicles(id) ON DELETE RESTRICT,
  reason TEXT NOT NULL,
  recorded_by_user_id UUID NOT NULL REFERENCES {{SCHEMA}}.users(id) ON DELETE RESTRICT,
  event_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Índices para paginación por cursor, alcance por sucursal y consulta por vehículo
CREATE INDEX IF NOT EXISTS idx_vehicle_kardex_event_date
  ON {{SCHEMA}}.vehicle_kardex (event_date DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_vehicle_kardex_branch_event_date
  ON {{SCHEMA}}.vehicle_kardex (branch_id, event_date DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_vehicle_kardex_primary_vehicle
  ON {{SCHEMA}}.vehicle_kardex (primary_vehicle_id, event_date DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_vehicle_kardex_incoming_vehicle
  ON {{SCHEMA}}.vehicle_kardex (incoming_vehicle_id, event_date DESC, id DESC)
  WHERE incoming_vehicle_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_vehicle_kardex_outgoing_vehicle
  ON {{SCHEMA}}.vehicle_kardex (outgoing_vehicle_id, event_date DESC, id DESC)
  WHERE outgoing_vehicle_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_vehicle_kardex_mobile_unit
  ON {{SCHEMA}}.vehicle_kardex (mobile_unit_id, event_date DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_vehicle_kardex_recorded_by
  ON {{SCHEMA}}.vehicle_kardex (recorded_by_user_id);
