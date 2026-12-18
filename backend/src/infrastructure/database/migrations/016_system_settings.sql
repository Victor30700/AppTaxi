-- 016_system_settings.sql
-- Tabla singleton de configuración global del sistema (branding + configuración de mapas).
-- - Branding (`app_name`, `logo_*`, `support_*`): editable por ADMIN desde el Panel Admin.
-- - Mapas (`map_*`): solo lectura vía API autenticada (JWT); editable únicamente por CLI interna.

CREATE TABLE IF NOT EXISTS {{SCHEMA}}.system_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  app_name VARCHAR(120) NOT NULL DEFAULT 'AppTaxi',
  logo_storage_path TEXT NULL,
  logo_url TEXT NULL,
  support_phone VARCHAR(40) NULL,
  support_email VARCHAR(160) NULL,
  map_pmtiles_url TEXT NULL,
  map_glyphs_url TEXT NULL,
  map_sprites_url TEXT NULL,
  map_max_zoom SMALLINT NOT NULL DEFAULT 15 CHECK (map_max_zoom BETWEEN 1 AND 22),
  updated_by_user_id UUID NULL REFERENCES {{SCHEMA}}.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO {{SCHEMA}}.system_settings (
  id,
  app_name,
  map_pmtiles_url,
  map_glyphs_url,
  map_sprites_url,
  map_max_zoom
)
VALUES (
  1,
  'AppTaxi',
  'https://maps.avigenixapp.com/bolivia_region.pmtiles',
  NULL,
  NULL,
  15
)
ON CONFLICT (id) DO NOTHING;
