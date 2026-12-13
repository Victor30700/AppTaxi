-- Migración 012: Auditoría de ediciones de conductores en kardex y archivo histórico de fotos de CI

-- 1. Enum y tabla de documentos históricos del conductor (CI anverso / reverso)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    INNER JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'driver_document_type'
      AND n.nspname = '{{SCHEMA}}'
  ) THEN
    CREATE TYPE {{SCHEMA}}.driver_document_type AS ENUM (
      'CI_FRONT',
      'CI_BACK'
    );
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS {{SCHEMA}}.driver_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_user_id UUID NOT NULL REFERENCES {{SCHEMA}}.driver_profiles(user_id) ON DELETE CASCADE,
  document_type {{SCHEMA}}.driver_document_type NOT NULL,
  storage_path TEXT NOT NULL,
  is_current BOOLEAN NOT NULL DEFAULT TRUE,
  archived_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_driver_documents_current_type
  ON {{SCHEMA}}.driver_documents (driver_user_id, document_type)
  WHERE is_current = TRUE;

CREATE INDEX IF NOT EXISTS idx_driver_documents_driver_current
  ON {{SCHEMA}}.driver_documents (driver_user_id)
  WHERE is_current = TRUE;

-- Backfill de documentos de CI existentes en driver_profiles
INSERT INTO {{SCHEMA}}.driver_documents (driver_user_id, document_type, storage_path, is_current)
SELECT dp.user_id, 'CI_FRONT'::{{SCHEMA}}.driver_document_type, dp.ci_front_path, TRUE
FROM {{SCHEMA}}.driver_profiles dp
WHERE dp.ci_front_path IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM {{SCHEMA}}.driver_documents dd
    WHERE dd.driver_user_id = dp.user_id AND dd.document_type = 'CI_FRONT' AND dd.is_current = TRUE
  );

INSERT INTO {{SCHEMA}}.driver_documents (driver_user_id, document_type, storage_path, is_current)
SELECT dp.user_id, 'CI_BACK'::{{SCHEMA}}.driver_document_type, dp.ci_back_path, TRUE
FROM {{SCHEMA}}.driver_profiles dp
WHERE dp.ci_back_path IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM {{SCHEMA}}.driver_documents dd
    WHERE dd.driver_user_id = dp.user_id AND dd.document_type = 'CI_BACK' AND dd.is_current = TRUE
  );

-- 2. Nuevos tipos de movimiento en driver_kardex_type
ALTER TYPE {{SCHEMA}}.driver_kardex_type ADD VALUE IF NOT EXISTS 'DRIVER_EDIT';
ALTER TYPE {{SCHEMA}}.driver_kardex_type ADD VALUE IF NOT EXISTS 'DOCUMENT_UPDATE';
ALTER TYPE {{SCHEMA}}.driver_kardex_type ADD VALUE IF NOT EXISTS 'VERIFICATION_CHANGE';

-- 3. Columnas de auditoría y móvil opcional en driver_kardex
ALTER TABLE {{SCHEMA}}.driver_kardex
  ALTER COLUMN mobile_unit_id DROP NOT NULL,
  ALTER COLUMN mobile_number DROP NOT NULL;

ALTER TABLE {{SCHEMA}}.driver_kardex
  ADD COLUMN IF NOT EXISTS changed_field VARCHAR(64) NULL,
  ADD COLUMN IF NOT EXISTS previous_value TEXT NULL,
  ADD COLUMN IF NOT EXISTS new_value TEXT NULL,
  ADD COLUMN IF NOT EXISTS previous_document_id UUID NULL REFERENCES {{SCHEMA}}.driver_documents(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS new_document_id UUID NULL REFERENCES {{SCHEMA}}.driver_documents(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_driver_kardex_previous_document
  ON {{SCHEMA}}.driver_kardex (previous_document_id)
  WHERE previous_document_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_driver_kardex_new_document
  ON {{SCHEMA}}.driver_kardex (new_document_id)
  WHERE new_document_id IS NOT NULL;
