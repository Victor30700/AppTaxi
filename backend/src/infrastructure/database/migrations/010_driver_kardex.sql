-- Migración 010: Kardex de Conductores en Móviles (TAXI-2)

-- 1. Enum de tipos de movimiento del Kardex de Conductores
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    INNER JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'driver_kardex_type'
      AND n.nspname = '{{SCHEMA}}'
  ) THEN
    CREATE TYPE {{SCHEMA}}.driver_kardex_type AS ENUM (
      'ENTRY',
      'EXIT',
      'SWAP',
      'MOBILE_NUMBER_CHANGE'
    );
  END IF;
END
$$;

-- 2. Tabla de auditoría / Kardex de Conductores
CREATE TABLE IF NOT EXISTS {{SCHEMA}}.driver_kardex (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES {{SCHEMA}}.branches(id) ON DELETE RESTRICT,
  mobile_unit_id UUID NOT NULL REFERENCES {{SCHEMA}}.mobile_units(id) ON DELETE RESTRICT,
  mobile_number VARCHAR(20) NOT NULL,
  previous_mobile_number VARCHAR(20) NULL,
  movement_type {{SCHEMA}}.driver_kardex_type NOT NULL,
  incoming_driver_id UUID NULL REFERENCES {{SCHEMA}}.users(id) ON DELETE RESTRICT,
  outgoing_driver_id UUID NULL REFERENCES {{SCHEMA}}.users(id) ON DELETE RESTRICT,
  reason TEXT NOT NULL,
  recorded_by_user_id UUID NOT NULL REFERENCES {{SCHEMA}}.users(id) ON DELETE RESTRICT,
  event_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Índices para paginación por cursor, alcance por sucursal, historial por móvil y búsqueda por conductor
CREATE INDEX IF NOT EXISTS idx_driver_kardex_event_date
  ON {{SCHEMA}}.driver_kardex (event_date DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_driver_kardex_branch_event_date
  ON {{SCHEMA}}.driver_kardex (branch_id, event_date DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_driver_kardex_incoming_driver
  ON {{SCHEMA}}.driver_kardex (incoming_driver_id, event_date DESC, id DESC)
  WHERE incoming_driver_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_driver_kardex_outgoing_driver
  ON {{SCHEMA}}.driver_kardex (outgoing_driver_id, event_date DESC, id DESC)
  WHERE outgoing_driver_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_driver_kardex_mobile_unit
  ON {{SCHEMA}}.driver_kardex (mobile_unit_id, event_date DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_driver_kardex_mobile_number
  ON {{SCHEMA}}.driver_kardex (branch_id, mobile_number, event_date DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_driver_kardex_recorded_by
  ON {{SCHEMA}}.driver_kardex (recorded_by_user_id);
