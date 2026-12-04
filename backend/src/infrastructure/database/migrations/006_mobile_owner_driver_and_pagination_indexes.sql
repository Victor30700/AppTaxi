-- Migración 006: Soporte de conductor propietario (owner_driver_id) en mobile_units
-- e índices de paginación por cursor (keyset) para partners y mobile_units.

-- 1. Permitir que el propietario de un móvil (cuando driver_is_owner = FALSE) sea
--    un socio externo (owner_partner_id) O bien otro conductor registrado (owner_driver_id).
ALTER TABLE {{SCHEMA}}.mobile_units
  ADD COLUMN IF NOT EXISTS owner_driver_id UUID NULL
  REFERENCES {{SCHEMA}}.users(id) ON DELETE RESTRICT;

ALTER TABLE {{SCHEMA}}.mobile_units
  DROP CONSTRAINT IF EXISTS chk_mobile_units_owner;

ALTER TABLE {{SCHEMA}}.mobile_units
  ADD CONSTRAINT chk_mobile_units_owner CHECK (
    (driver_is_owner = TRUE AND owner_partner_id IS NULL AND owner_driver_id IS NULL)
    OR (
      driver_is_owner = FALSE
      AND (
        (owner_partner_id IS NOT NULL AND owner_driver_id IS NULL)
        OR (owner_partner_id IS NULL AND owner_driver_id IS NOT NULL)
      )
    )
  );

CREATE INDEX IF NOT EXISTS idx_mobile_units_owner_driver_id
  ON {{SCHEMA}}.mobile_units (owner_driver_id)
  WHERE owner_driver_id IS NOT NULL;

-- 2. Índices de paginación por cursor (ORDER BY created_at DESC, id DESC)
CREATE INDEX IF NOT EXISTS idx_partners_branch_created_cursor
  ON {{SCHEMA}}.partners (branch_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_partners_created_cursor
  ON {{SCHEMA}}.partners (created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_mobile_units_branch_created_cursor
  ON {{SCHEMA}}.mobile_units (branch_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_mobile_units_created_cursor
  ON {{SCHEMA}}.mobile_units (created_at DESC, id DESC);
