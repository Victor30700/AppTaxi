-- Migración 014: Rangos de números en mobile_groups y Calendario de Turnos y Roles (shift_templates & shift_assignments)

-- 1. Rangos fijos opcionales en mobile_groups (ej. Grupo A: 00-17)
ALTER TABLE {{SCHEMA}}.mobile_groups
  ADD COLUMN IF NOT EXISTS range_start INTEGER NULL,
  ADD COLUMN IF NOT EXISTS range_end INTEGER NULL;

ALTER TABLE {{SCHEMA}}.mobile_groups
  DROP CONSTRAINT IF EXISTS chk_mobile_groups_range;

ALTER TABLE {{SCHEMA}}.mobile_groups
  ADD CONSTRAINT chk_mobile_groups_range CHECK (
    (range_start IS NULL AND range_end IS NULL)
    OR (
      range_start IS NOT NULL
      AND range_end IS NOT NULL
      AND range_start >= 0
      AND range_end >= range_start
    )
  );

-- 2. Modo de asignación de turno (por grupo de móviles o por rango numérico)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    INNER JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'shift_assignment_mode'
      AND n.nspname = '{{SCHEMA}}'
  ) THEN
    CREATE TYPE {{SCHEMA}}.shift_assignment_mode AS ENUM (
      'GROUP',
      'MOBILE_RANGE'
    );
  END IF;
END
$$;

-- 3. Plantillas de turnos configurables por sucursal (DÍA, TARDE, NOCHE)
CREATE TABLE IF NOT EXISTS {{SCHEMA}}.shift_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES {{SCHEMA}}.branches(id) ON DELETE RESTRICT,
  code VARCHAR(30) NOT NULL,
  name VARCHAR(80) NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  crosses_midnight BOOLEAN NOT NULL DEFAULT FALSE,
  assignment_mode {{SCHEMA}}.shift_assignment_mode NOT NULL DEFAULT 'GROUP',
  color VARCHAR(7) NOT NULL DEFAULT '#3B82F6',
  sort_order INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_shift_templates_color_hex CHECK (color ~ '^#[0-9A-Fa-f]{6}$')
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_shift_templates_branch_code
  ON {{SCHEMA}}.shift_templates (branch_id, UPPER(TRIM(code)));

CREATE INDEX IF NOT EXISTS idx_shift_templates_branch_active
  ON {{SCHEMA}}.shift_templates (branch_id, is_active, sort_order);

-- Sembrar 3 turnos por defecto (DÍA, TARDE, NOCHE) para las sucursales existentes
INSERT INTO {{SCHEMA}}.shift_templates (
  branch_id, code, name, start_time, end_time, crosses_midnight, assignment_mode, color, sort_order
)
SELECT b.id, v.code, v.name, v.start_time::time, v.end_time::time, v.crosses_midnight,
       v.assignment_mode::{{SCHEMA}}.shift_assignment_mode, v.color, v.sort_order
FROM {{SCHEMA}}.branches b
CROSS JOIN (
  VALUES
    ('DAY', 'Mañana', '06:00', '12:00', FALSE, 'GROUP', '#3B82F6', 1),
    ('AFTERNOON', 'Tarde', '12:00', '18:00', FALSE, 'GROUP', '#F59E0B', 2),
    ('NIGHT', 'Noche', '21:00', '06:00', TRUE, 'MOBILE_RANGE', '#6B7280', 3)
) AS v(code, name, start_time, end_time, crosses_midnight, assignment_mode, color, sort_order)
WHERE NOT EXISTS (
  SELECT 1 FROM {{SCHEMA}}.shift_templates st
  WHERE st.branch_id = b.id AND UPPER(TRIM(st.code)) = v.code
);

-- 4. Asignaciones concretas del calendario por fecha, sucursal y turno
CREATE TABLE IF NOT EXISTS {{SCHEMA}}.shift_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES {{SCHEMA}}.branches(id) ON DELETE RESTRICT,
  shift_template_id UUID NOT NULL REFERENCES {{SCHEMA}}.shift_templates(id) ON DELETE CASCADE,
  shift_date DATE NOT NULL,
  mobile_group_id UUID NULL REFERENCES {{SCHEMA}}.mobile_groups(id) ON DELETE RESTRICT,
  range_start INTEGER NULL,
  range_end INTEGER NULL,
  notes VARCHAR(255) NULL,
  created_by_user_id UUID NULL REFERENCES {{SCHEMA}}.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_shift_assignments_target CHECK (
    (mobile_group_id IS NOT NULL AND range_start IS NULL AND range_end IS NULL)
    OR (
      mobile_group_id IS NULL
      AND range_start IS NOT NULL
      AND range_end IS NOT NULL
      AND range_start >= 0
      AND range_end >= range_start
    )
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_shift_assignments_branch_template_date
  ON {{SCHEMA}}.shift_assignments (branch_id, shift_template_id, shift_date);

CREATE INDEX IF NOT EXISTS idx_shift_assignments_branch_date
  ON {{SCHEMA}}.shift_assignments (branch_id, shift_date);
