-- Migración 003: Fotos etiquetadas de vehículos, Socios/Inquilinos, Grupos, Tipos de Móvil y Móviles

CREATE TYPE {{SCHEMA}}.vehicle_photo_tag AS ENUM (
  'FRONT',
  'BACK',
  'SIDE_LEFT',
  'SIDE_RIGHT',
  'INTERIOR',
  'PLATE'
);

CREATE TYPE {{SCHEMA}}.partner_affiliate_type AS ENUM (
  'SOCIO',
  'INQUILINO'
);

-- 1. Múltiples fotos por vehículo (1 foto por tag/ángulo; PLATE se usará para OCR)
CREATE TABLE IF NOT EXISTS {{SCHEMA}}.vehicle_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES {{SCHEMA}}.vehicles(id) ON DELETE CASCADE,
  tag {{SCHEMA}}.vehicle_photo_tag NOT NULL,
  photo_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_vehicle_photos_vehicle_tag UNIQUE (vehicle_id, tag)
);

CREATE INDEX IF NOT EXISTS idx_vehicle_photos_vehicle_id
  ON {{SCHEMA}}.vehicle_photos (vehicle_id);

CREATE TRIGGER trg_vehicle_photos_updated_at
  BEFORE UPDATE ON {{SCHEMA}}.vehicle_photos
  FOR EACH ROW
  EXECUTE FUNCTION {{SCHEMA}}.set_updated_at();

-- 2. Socios / Inquilinos (propietarios que no necesariamente conducen)
CREATE TABLE IF NOT EXISTS {{SCHEMA}}.partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES {{SCHEMA}}.branches(id) ON DELETE RESTRICT,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  entry_date DATE NOT NULL,
  affiliate_type {{SCHEMA}}.partner_affiliate_type NOT NULL DEFAULT 'SOCIO',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partners_branch_id
  ON {{SCHEMA}}.partners (branch_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_partners_branch_phone
  ON {{SCHEMA}}.partners (branch_id, phone);

CREATE TRIGGER trg_partners_updated_at
  BEFORE UPDATE ON {{SCHEMA}}.partners
  FOR EACH ROW
  EXECUTE FUNCTION {{SCHEMA}}.set_updated_at();

-- 3. Grupos de Móviles (Grupo A .. Grupo Z)
CREATE TABLE IF NOT EXISTS {{SCHEMA}}.mobile_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_mobile_groups_code
  ON {{SCHEMA}}.mobile_groups (UPPER(TRIM(code)));

CREATE TRIGGER trg_mobile_groups_updated_at
  BEFORE UPDATE ON {{SCHEMA}}.mobile_groups
  FOR EACH ROW
  EXECUTE FUNCTION {{SCHEMA}}.set_updated_at();

INSERT INTO {{SCHEMA}}.mobile_groups (code, name)
VALUES
  ('A', 'Grupo A'), ('B', 'Grupo B'), ('C', 'Grupo C'), ('D', 'Grupo D'),
  ('E', 'Grupo E'), ('F', 'Grupo F'), ('G', 'Grupo G'), ('H', 'Grupo H'),
  ('I', 'Grupo I'), ('J', 'Grupo J'), ('K', 'Grupo K'), ('L', 'Grupo L'),
  ('M', 'Grupo M'), ('N', 'Grupo N'), ('O', 'Grupo O'), ('P', 'Grupo P'),
  ('Q', 'Grupo Q'), ('R', 'Grupo R'), ('S', 'Grupo S'), ('T', 'Grupo T'),
  ('U', 'Grupo U'), ('V', 'Grupo V'), ('W', 'Grupo W'), ('X', 'Grupo X'),
  ('Y', 'Grupo Y'), ('Z', 'Grupo Z')
ON CONFLICT ((UPPER(TRIM(code)))) DO NOTHING;

-- 4. Tipos de Móvil (selección única por móvil)
CREATE TABLE IF NOT EXISTS {{SCHEMA}}.mobile_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_mobile_types_name
  ON {{SCHEMA}}.mobile_types (LOWER(TRIM(name)));

CREATE TRIGGER trg_mobile_types_updated_at
  BEFORE UPDATE ON {{SCHEMA}}.mobile_types
  FOR EACH ROW
  EXECUTE FUNCTION {{SCHEMA}}.set_updated_at();

INSERT INTO {{SCHEMA}}.mobile_types (name, description)
VALUES
  ('Automóvil', 'Vehículo sedán o hatchback estándar'),
  ('Minivan', 'Vehículo familiar de mayor capacidad de pasajeros'),
  ('Carga', 'Vehículo habilitado para transporte de carga liviana'),
  ('Vagoneta', 'Vehículo tipo vagoneta / SUV con maletero amplio')
ON CONFLICT ((LOWER(TRIM(name)))) DO NOTHING;

-- 5. Móviles (emparejamiento Conductor + Vehículo + Nro. Móvil + Grupo + Tipo + Propietario)
CREATE TABLE IF NOT EXISTS {{SCHEMA}}.mobile_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES {{SCHEMA}}.branches(id) ON DELETE RESTRICT,
  mobile_number TEXT NOT NULL,
  driver_id UUID NOT NULL REFERENCES {{SCHEMA}}.users(id) ON DELETE RESTRICT,
  vehicle_id UUID NOT NULL REFERENCES {{SCHEMA}}.vehicles(id) ON DELETE RESTRICT,
  group_id UUID NOT NULL REFERENCES {{SCHEMA}}.mobile_groups(id) ON DELETE RESTRICT,
  mobile_type_id UUID NOT NULL REFERENCES {{SCHEMA}}.mobile_types(id) ON DELETE RESTRICT,
  driver_is_owner BOOLEAN NOT NULL DEFAULT TRUE,
  owner_partner_id UUID NULL REFERENCES {{SCHEMA}}.partners(id) ON DELETE RESTRICT,
  entry_date DATE NOT NULL,
  affiliate_type {{SCHEMA}}.partner_affiliate_type NOT NULL DEFAULT 'SOCIO',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_mobile_units_owner CHECK (
    (driver_is_owner = TRUE AND owner_partner_id IS NULL)
    OR (driver_is_owner = FALSE AND owner_partner_id IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_mobile_units_branch_id
  ON {{SCHEMA}}.mobile_units (branch_id);

CREATE INDEX IF NOT EXISTS idx_mobile_units_driver_id
  ON {{SCHEMA}}.mobile_units (driver_id);

CREATE INDEX IF NOT EXISTS idx_mobile_units_vehicle_id
  ON {{SCHEMA}}.mobile_units (vehicle_id);

CREATE INDEX IF NOT EXISTS idx_mobile_units_group_id
  ON {{SCHEMA}}.mobile_units (group_id);

CREATE INDEX IF NOT EXISTS idx_mobile_units_mobile_type_id
  ON {{SCHEMA}}.mobile_units (mobile_type_id);

CREATE INDEX IF NOT EXISTS idx_mobile_units_owner_partner_id
  ON {{SCHEMA}}.mobile_units (owner_partner_id)
  WHERE owner_partner_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_mobile_units_branch_number_active
  ON {{SCHEMA}}.mobile_units (branch_id, UPPER(TRIM(mobile_number)))
  WHERE is_active = TRUE;

CREATE UNIQUE INDEX IF NOT EXISTS uq_mobile_units_driver_active
  ON {{SCHEMA}}.mobile_units (driver_id)
  WHERE is_active = TRUE;

CREATE UNIQUE INDEX IF NOT EXISTS uq_mobile_units_vehicle_active
  ON {{SCHEMA}}.mobile_units (vehicle_id)
  WHERE is_active = TRUE;

CREATE TRIGGER trg_mobile_units_updated_at
  BEFORE UPDATE ON {{SCHEMA}}.mobile_units
  FOR EACH ROW
  EXECUTE FUNCTION {{SCHEMA}}.set_updated_at();
