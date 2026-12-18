-- 017_system_settings_phone_country_code.sql
-- Almacena el código telefónico de país del teléfono de soporte de forma exacta
-- para evitar ambigüedad al devolver supportPhoneCountryCode y supportPhoneNumber.

ALTER TABLE {{SCHEMA}}.system_settings
  ADD COLUMN IF NOT EXISTS support_phone_country_code VARCHAR(8) NULL;
