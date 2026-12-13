# Módulo de Calendario de Turnos y Roles (`/api/v1/shifts`)

Gestión de horarios de turnos por sucursal (`shift_templates`) y asignaciones diarias del calendario (`shift_assignments`), integradas con los grupos de `mobile_groups`.

> **Decisión de producto (Grupos flexibles):** Los grupos de móviles (`Grupo A`, `Grupo B`, etc.) trabajan con **numeración flexible** (sin rangos fijos obligatorios; `rangeStart`/`rangeEnd` permanecen en `null`). El frontend **no debe enviar** `rangeStart` ni `rangeEnd` al crear/editar grupos ni exigir rangos en móviles. En el calendario, `displayLabel` se muestra automáticamente como `"Mañana: Grupo A"` (sin paréntesis de rango).

## Conceptos Clave

- **Plantillas de turno (`shift_templates`):** cada sucursal tiene sus propios horarios. Si una sucursal aún no tiene plantillas, se siembran automáticamente 3 por defecto:
  - `DAY` (*Mañana*): `06:00 - 12:00`, `crossesMidnight: false`, `assignmentMode: GROUP`, `#3B82F6`
  - `AFTERNOON` (*Tarde*): `12:00 - 18:00`, `crossesMidnight: false`, `assignmentMode: GROUP`, `#F59E0B`
  - `NIGHT` (*Noche*): `21:00 - 06:00`, `crossesMidnight: true`, `assignmentMode: MOBILE_RANGE`, `#6B7280`
- **Modos de asignación (`assignmentMode`):**
  - `GROUP`: asigna un `mobile_groups.id` (ej. `Grupo A (00-17)`).
  - `MOBILE_RANGE`: asigna un rango numérico de móviles (`rangeStart`–`rangeEnd`, ej. `129-138`).
- **Turnos que cruzan medianoche (`crossesMidnight: true`):** se guardan con `shiftDate` igual a la fecha de inicio y el response calcula automáticamente `endDate = shiftDate + 1 día` para facilitar su renderizado en calendarios (Mes / Semana / Agenda).
- **Zona horaria operativa:** `America/La_Paz` (`UTC-4`).

---

## 1. Plantillas de Turno

- `GET /api/v1/shifts/templates?branchId=...` (`ADMIN`, `BRANCH_ADMIN`) — Lista plantillas (siembra las 3 por defecto si no existen).
- `POST /api/v1/shifts/templates` (`ADMIN`, `BRANCH_ADMIN`) — Crea una plantilla personalizada (`code`, `name`, `startTime`, `endTime`, `crossesMidnight?`, `assignmentMode`, `color?`, `sortOrder?`).
- `PATCH /api/v1/shifts/templates/:id` (`ADMIN`, `BRANCH_ADMIN`) — Edita horarios, nombre, color, orden, modo o `isActive`.

---

## 2. Consultar Calendario por Rango de Fechas

- **Endpoint:** `GET /api/v1/shifts/calendar`
- **Roles:** `ADMIN`, `BRANCH_ADMIN`
- **Query Params:** `branchId?` (obligatorio para `ADMIN`), `fromDate` (`YYYY-MM-DD`, obligatorio), `toDate` (`YYYY-MM-DD`, obligatorio, máx. 93 días).
- **Respuesta `200 OK`:**
  - `branchId`, `fromDate`, `toDate`
  - `templates`: `ShiftTemplateView[]`
  - `assignments`: `ShiftAssignmentView[]` (incluye `shiftDate`, `endDate`, `startTime`, `endTime`, `crossesMidnight`, `color`, `template`, `mobileGroup`, `rangeStart`, `rangeEnd`, `rangeLabel`, `displayLabel`, `notes`).

---

## 3. Generar Rotación Automática

- **Endpoint:** `POST /api/v1/shifts/generate`
- **Roles:** `ADMIN`, `BRANCH_ADMIN`
- **Body:**

```json
{
  "branchId": "5a00a465-9709-47d7-926b-a3fa47e92b80",
  "fromDate": "2026-12-01",
  "toDate": "2026-12-31",
  "overwrite": false,
  "dayGroups": {
    "startingGroupIndex": 0,
    "alternateDayAfternoonOnCycle": true
  },
  "nightRange": {
    "minMobileNumber": 0,
    "maxMobileNumber": 210,
    "blockSize": 10,
    "startNumber": 129
  }
}
```

- **Respuesta `201 Created`:** `{ branchId, fromDate, toDate, created, updated, skipped, assignments }`.

---

## 4. Edición Manual de Asignaciones

- `POST /api/v1/shifts/assignments` — Crea (o sobrescribe con `overwrite: true`) una celda manual (`shiftTemplateId`, `shiftDate`, `mobileGroupId` o `rangeStart`/`rangeEnd`, `notes?`).
- `PATCH /api/v1/shifts/assignments/:id` — Edita grupo, rango numérico, fecha o notas de una celda puntual.
- `DELETE /api/v1/shifts/assignments/:id` — Elimina definitivamente una celda del calendario (`{ deleted: true, id }`).

---

## 5. Turno Activo Actual

- **Endpoint:** `GET /api/v1/shifts/current?branchId=...&at=...`
- **Roles:** `ADMIN`, `BRANCH_ADMIN`, `DRIVER`
- **Comportamiento:** Evalúa la hora en `America/La_Paz` (actual o la indicada en `at` ISO-8601), incluyendo turnos del día anterior que crucen medianoche, y retorna `{ branchId, evaluatedAt, timezone, localDate, localTime, activeShifts }`.
