-- 015_ocr_worker_verifications.sql
-- Soporte para el worker efímero OCR (placas + CI boliviano):
--   1. Fecha de vencimiento del CI (`ci_expires_at`) en `driver_profiles`.
--   2. Permitir `recorded_by_user_id IS NULL` en `vehicle_kardex` y `driver_kardex`
--      para auditar verificaciones automáticas como "Worker Automático".
--   3. Índices parciales para consultas rápidas de pendientes en lotes.

ALTER TABLE {{SCHEMA}}.driver_profiles
  ADD COLUMN IF NOT EXISTS ci_expires_at DATE NULL;

ALTER TABLE {{SCHEMA}}.vehicle_kardex
  ALTER COLUMN recorded_by_user_id DROP NOT NULL;

ALTER TABLE {{SCHEMA}}.driver_kardex
  ALTER COLUMN recorded_by_user_id DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_vehicles_pending_plate_verification
  ON {{SCHEMA}}.vehicles (updated_at ASC, id ASC)
  WHERE plate_verification_status = 'PENDING';

CREATE INDEX IF NOT EXISTS idx_driver_profiles_pending_ci_verification
  ON {{SCHEMA}}.driver_profiles (updated_at ASC, user_id ASC)
  WHERE verification_status = 'PENDING'
    AND ci_front_path IS NOT NULL
    AND ci_back_path IS NOT NULL;
