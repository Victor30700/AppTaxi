-- Migración 007: Índice trigram sobre mobile_number para búsqueda rápida en GET /mobile-units
-- (plate y ci_number ya cuentan con índices pg_trgm en migraciones 004 y 005).

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_mobile_units_number_trgm
  ON {{SCHEMA}}.mobile_units
  USING gin (mobile_number gin_trgm_ops);
