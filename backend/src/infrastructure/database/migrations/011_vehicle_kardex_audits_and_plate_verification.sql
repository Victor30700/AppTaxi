-- Migración 011: Auditoría de ediciones de vehículos en kardex, archivo histórico de fotos PLATE/FRONT y verificación de placa (TAXI-3)

-- 1. Campos de verificación de placa en vehicles
ALTER TABLE {{SCHEMA}}.vehicles
  ADD COLUMN IF NOT EXISTS plate_verification_status {{SCHEMA}}.verification_status NOT NULL DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS plate_verification_notes TEXT NULL,
  ADD COLUMN IF NOT EXISTS plate_verified_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS plate_verified_by_user_id UUID NULL REFERENCES {{SCHEMA}}.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_vehicles_plate_verification
  ON {{SCHEMA}}.vehicles (branch_id, plate_verification_status);

-- 2. Archivo histórico de fotos en vehicle_photos (is_current + archived_at)
ALTER TABLE {{SCHEMA}}.vehicle_photos
  ADD COLUMN IF NOT EXISTS is_current BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ NULL;

ALTER TABLE {{SCHEMA}}.vehicle_photos
  DROP CONSTRAINT IF EXISTS uq_vehicle_photos_vehicle_tag;

CREATE UNIQUE INDEX IF NOT EXISTS uq_vehicle_photos_current_tag
  ON {{SCHEMA}}.vehicle_photos (vehicle_id, tag)
  WHERE is_current = TRUE;

CREATE INDEX IF NOT EXISTS idx_vehicle_photos_vehicle_current
  ON {{SCHEMA}}.vehicle_photos (vehicle_id)
  WHERE is_current = TRUE;

-- 3. Nuevos tipos de movimiento en vehicle_kardex_type
ALTER TYPE {{SCHEMA}}.vehicle_kardex_type ADD VALUE IF NOT EXISTS 'VEHICLE_EDIT';
ALTER TYPE {{SCHEMA}}.vehicle_kardex_type ADD VALUE IF NOT EXISTS 'PHOTO_UPDATE';
ALTER TYPE {{SCHEMA}}.vehicle_kardex_type ADD VALUE IF NOT EXISTS 'PLATE_VERIFICATION_CHANGE';

-- 4. Columnas de auditoría y móvil opcional en vehicle_kardex
ALTER TABLE {{SCHEMA}}.vehicle_kardex
  ALTER COLUMN mobile_unit_id DROP NOT NULL,
  ALTER COLUMN mobile_number DROP NOT NULL;

ALTER TABLE {{SCHEMA}}.vehicle_kardex
  ADD COLUMN IF NOT EXISTS changed_field VARCHAR(64) NULL,
  ADD COLUMN IF NOT EXISTS previous_value TEXT NULL,
  ADD COLUMN IF NOT EXISTS new_value TEXT NULL,
  ADD COLUMN IF NOT EXISTS previous_photo_id UUID NULL REFERENCES {{SCHEMA}}.vehicle_photos(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS new_photo_id UUID NULL REFERENCES {{SCHEMA}}.vehicle_photos(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_vehicle_kardex_previous_photo
  ON {{SCHEMA}}.vehicle_kardex (previous_photo_id)
  WHERE previous_photo_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_vehicle_kardex_new_photo
  ON {{SCHEMA}}.vehicle_kardex (new_photo_id)
  WHERE new_photo_id IS NOT NULL;
