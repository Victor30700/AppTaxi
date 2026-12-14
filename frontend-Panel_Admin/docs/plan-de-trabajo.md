# Plan de Trabajo Blindado — Implementación Frontend (Panel Administrativo AppTaxi)

**Fecha:** 2026-12-13  
**Rama base:** `develop` (sincronizada con `origin/develop` en `d41885f`)  
**Responsable:** Victor (`victor` / `Victor3070`)  
**Proyecto Kanban:** `TAXI` (Aloja Kanban) — 4 HUs asignadas / **27 criterios de aceptación**

---

## 1. Resumen Ejecutivo y Orden de Fases

Todas las dependencias de backend ya están integradas y verificadas directamente en los DTOs y controladores de `backend/src/api/` (`vehicle.dto.ts`, `driver.dto.ts`, `mobile-unit.dto.ts`, `kardex.dto.ts`, `shift.dto.ts`).

| Fase | Código | Prioridad | Título | Criterios | Módulo(s) Frontend | Dependencias |
| :---: | :--- | :--- | :--- | :---: | :--- | :--- |
| **Fase 1** | **TAXI-4** | Media | Motivo del cambio y reemplazo temporal en edición de flota | 6 | `vehicles`, `drivers`, `mobile-units` | Ninguna (habilita pruebas reales con motivo en Kardex) |
| **Fase 2** | **TAXI-5** | Alta | Módulo de Kardex de Vehículos y Conductores | 7 | `kardex` (nuevo), `AdminShell`, `App`, `vehicles`, `drivers` | Ninguna (se beneficia de `TAXI-4`) |
| **Fase 3** | **TAXI-12** | Media | Botones de Exportación a PDF para Kardex de Vehículos y Conductores | 6 | `api-client`, `kardex` | **Requiere Fase 2 (`TAXI-5`)** |
| **Fase 4** | **TAXI-9** | Alta | Calendario de Turnos y Roles (integración `/shifts` y `/mobile-groups`) | 8 | `shifts` (nuevo), `mobile-units`, `AdminShell`, `App` | Independiente (reutiliza `mobileUnitsApi`) |

---

## 2. Blindaje Técnico: Hallazgos Críticos del Contraste Backend vs. Frontend vs. Aloja

Al contrastar los DTOs reales del backend (`ValidationPipe` con `forbidNonWhitelisted`) contra las HUs de Aloja y el código actual de `frontend-Panel_Admin`, se detectaron **6 puntos críticos** que este plan previene explícitamente:

1. **Query params estrictos en Kardex individual (`forbidNonWhitelisted`):**
   - `GET /api/v1/kardex/vehicles/by-plate` (`VehicleKardexByPlateQueryDto`) acepta **únicamente**: `plate`, `fromDate`, `toDate`, `cursor`, `limit`. **NO enviar** `movementType` ni `reason` a este endpoint (sí están permitidos en `/kardex/vehicles/export/pdf`).
   - `GET /api/v1/kardex/drivers/by-driver` (`DriverKardexByDriverQueryDto`) acepta **únicamente**: `driverId`, `ciNumber`, `ciComplement`, `fromDate`, `toDate`, `cursor`, `limit`. **NO enviar** `movementType` ni `mobileNumber` a este endpoint (sí están permitidos en `/kardex/drivers/export/pdf`).
2. **Cliente HTTP sin Axios (usa `fetch` nativo):**
   - `frontend-Panel_Admin` no utiliza Axios; todo pasa por `src/lib/api-client.ts` (`fetch` + auto-refresh JWT en `401`).
   - Para `TAXI-12`, se añadirá `apiDownloadBlob()` en `src/lib/api-client.ts` con la misma lógica de token/refresh, extracción de `filename` desde `Content-Disposition`, lectura de `X-Export-Row-Count` y parseo seguro de errores JSON cuando el servidor responde `400`/`403`/`404`.
3. **Referencia a `MobileGroupsManageModal.tsx` en `TAXI-9`:**
   - Ese modal **no existe actualmente** en `src/features/mobile-units/`. En lugar de asumir su existencia o duplicar servicios, `TAXI-9` reutilizará `mobileUnitsApi.listGroups()` / `createGroup()` y agregará `updateGroup()` (`PATCH /mobile-groups/:id`) en `src/features/mobile-units/api/mobile-units.api.ts`, respetando estrictamente el modo de **grupos flexibles** (sin enviar `rangeStart`/`rangeEnd`).
4. **Exportación PDF/Excel en `TAXI-9` (`/shifts`):**
   - El backend de `/shifts` no expone endpoint propio de exportación binaria. Se implementará exportación limpia en cliente (`src/features/shifts/lib/shift-export.ts`): **Excel/CSV (UTF-8 BOM)** y **PDF imprimible (`window.print()` + `@media print` aprovechando la clase `no-print` ya existente en `AdminShell.tsx`)**.
5. **Regla `hideBranchSelector` en `AdminShell.tsx`:**
   - Actualmente oculta el selector en `/profile`, `/drivers/*`, `/vehicles/*`, `/mobile-units/*`.
   - Deberá ocultarlo **también** en las subrutas individuales de Kardex (`/kardex/vehicles/*` y `/kardex/drivers/*`), manteniéndolo **visible** en las vistas globales `/kardex/vehicles`, `/kardex/drivers` y en `/shifts`.
6. **Validaciones estrictas en `shift.dto.ts`:**
   - `fromDate`/`toDate`/`shiftDate`: estrictamente `YYYY-MM-DD`.
   - `startTime`/`endTime`: formato 24h `HH:mm`; `color`: `#RRGGBB`; `code` máx. 30; `name` máx. 80; `notes` máx. 255.
   - `POST /shifts/assignments` retorna `409 Conflict` si el slot ya existe y `overwrite` es `false` → mostrar mensaje en español y permitir sobrescribir explícitamente o editar el existente.

---

## 3. Estrategia de Skills Instaladas y Sistema de Diseño

Para garantizar calidad visual, rendimiento y cumplimiento estricto de `frontend-Panel_Admin/AGENTS.md`, cada fase aplicará las skills ya instaladas en el entorno:

| Skill | Rol en el Plan | Fases donde aplica |
| :--- | :--- | :--- |
| **`aloja-kanban`** | Consultar HUs, mover a `in-progress` al iniciar y a `in-review` al completar los criterios. | Todas (1–4) |
| **`ui-ux-pro-max`** *(obligatoria en HUs)* | Diseño de layouts Bento, jerarquía visual, formularios, estados vacíos, responsividad y claridad UX. | Todas (1–4) |
| **`react-best-practices`** | Evitar waterfalls en React Query, memoización en grilla de calendario/tablas, code-splitting con `React.lazy`, `staleTime: 0` en URLs firmadas. | Todas (1–4) |
| **`web-design-guidelines`** | Auditoría de accesibilidad (teclado, foco visible, contraste Light/Dark, `<search>`, `caption sr-only`, `scope="col"`). | Fases 2, 3 y 4 |
| **`impeccable` / `apple-design`** | Pulido visual, microinteracciones fluidas con `prefers-reduced-motion` y consistencia espacial sin romper `AGENTS.md`. | Fases 2 y 4 |
| **`modern-web-guidance`** *(referenciada en HUs)* | Instalar opcionalmente con `npx skills add https://github.com/googlechrome/modern-web-guidance --skill modern-web-guidance`. Sus reglas clave ya están incorporadas en `AGENTS.md` §6 (`<dialog>`, `popover="manual"`, `text-base sm:text-[14px]`, guard `isComposing`). | Todas (1–4) |

### Reglas Innegociables de Diseño y Arquitectura (`AGENTS.md` + `src/styles/tokens.css` + `src/ui/`)
- **Estética:** *Warm Bento Editorial & Obsidian Contrast*, fuente `Sora`, `.tabular-nums` en placas, fechas, horas, CIs, números de móvil y contadores.
- **Capa de tokens (`src/styles/tokens.css`):** consumir exclusivamente tokens Layer 2 (`--bg-canvas`, `--bg-card`, `--bg-card-subtle`, `--bg-obsidian`, `--action-primary-bg`, `--action-primary-ink`, `--border-subtle`, `--text-primary`, `--text-secondary`, `--badge-*`, `--status-*`, `--focus-ring`). **0 colores hex hardcodeados** (única excepción: `color` `#RRGGBB` persistido por backend en cada plantilla/evento de turno en `TAXI-9`).
- **Atomic Design (`src/ui/`):** importar siempre desde `src/ui`:
  - `Button`, `Badge`, `Input`, `Card`, `Avatar`, `UnitBadge`, `AccentPill`
  - `DropdownSelect` (prohibido `<select>` nativo), `DatePicker` (prohibido `<input type="date">` nativo), `FilterPills`, `BackLink`, `KpiStatCard`
  - `Modal` (`<dialog>` nativo), `CursorPaginationBar`, `FormSection`
  - `AdminShell`, `ListPageTemplate`, `FormPageTemplate`, `DetailPageTemplate`
- **Cero jerga técnica en UI:** prohibido mostrar `PostgreSQL`, `Supabase`, `BRANCH_ADMIN`, `America/La_Paz`, `crossesMidnight`, `GET /api/v1/...`, `isAssigned`, etc.
- **Responsive obligatorio:** tarjetas apiladas (`md:hidden`) en móvil + tablas Bento (`hidden md:block`) en escritorio; vista Agenda por defecto o de fácil acceso en móvil para Turnos.
- **Toasts:** Sonner en `top-center` sin botón de cierre (ya configurado en `src/App.tsx`).

---

## 4. Plan Detallado por Fase

---

### Fase 1 — `TAXI-4`: Motivo del cambio y reemplazo temporal en edición de flota

#### Alcance y Archivos
1. **Tipos (`src/types/`):**
   - `src/types/vehicle.types.ts`: añadir `reason?: string` en `UpdateVehiclePayload`.
   - `src/types/driver.types.ts`: añadir `reason?: string` en `UpdateDriverPayload`.
   - `src/types/mobile-unit.types.ts`: añadir `reason?: string` e `isTemporaryVehicleReplacement?: boolean` en `UpdateMobileUnitPayload`; añadir `primaryVehicle` opcional en `MobileUnitView` para reflejar el titular del backend.
2. **Servicios API:**
   - `src/features/vehicles/api/vehicles.api.ts`: pasar `reason: payload.reason` dentro de `cleanPayload(...)` en `updateVehicle`.
   - `src/features/drivers/api/drivers.api.ts`: `updateDriver` ya usa `cleanPayload(payload)`; verificar envío saneado y omisión cuando está vacío.
   - `src/features/mobile-units/api/mobile-units.api.ts`: en `updateMobileUnit`, incluir `reason` solo si `payload.reason?.trim()` no está vacío, e incluir `isTemporaryVehicleReplacement` cuando esté definido.
3. **Formularios de Edición:**
   - `src/features/vehicles/pages/VehicleFormPage.tsx`:
     - Campo opcional **Motivo del cambio** visible **solo en modo edición** (`isEditMode`).
     - Al detectar cambio de placa (comparación normalizada sin guiones/espacios/mayúsculas contra la placa original), mostrar aviso claro en UI (usando tokens `--badge-warning-*`) informando que la foto de placa anterior se archivará en el Kardex y será necesario subir una nueva foto para verificación.
   - `src/features/drivers/pages/DriverFormPage.tsx`:
     - Campo opcional **Motivo del cambio** visible **solo en modo edición**.
   - `src/features/mobile-units/pages/MobileUnitFormPage.tsx`:
     - Campo opcional **Motivo del cambio** visible **solo en modo edición**.
     - Al seleccionar un `vehicleId` diferente al vehículo actualmente asignado al móvil, mostrar checkbox opcional **Reemplazo temporal** (`isTemporaryVehicleReplacement`) con texto explicativo (*"Conserva el vehículo titular para poder retornar luego"*).
     - Si el usuario regresa al vehículo original antes de guardar, ocultar el checkbox y reiniciar su valor a `false`.

#### Criterios de Aceptación (`TAXI-4` — 6/6)
- [ ] Campo opcional *Motivo del cambio* (`reason`) exclusivamente en modo edición en Vehículos, Conductores y Móviles.
- [ ] Si queda vacío, se omite `reason` del payload; si tiene texto, se envía con `.trim()`.
- [ ] En edición de Móvil, al elegir vehículo distinto aparece checkbox *Reemplazo temporal* (`isTemporaryVehicleReplacement`) y se envía al guardar.
- [ ] Si vuelve al vehículo original antes de guardar, el checkbox se oculta y reinicia a `false`.
- [ ] Al cambiar placa en Vehículo, aviso claro sin tecnicismos sobre archivo de foto en Kardex y nueva verificación.
- [ ] Reutilización de `src/ui/` y `src/styles/tokens.css` (0 hex), Light/Dark, accesibilidad, `tsc -b` y `vite build` limpios.

---

### Fase 2 — `TAXI-5`: Módulo de Kardex de Vehículos y Conductores

#### Estructura del Módulo (`src/features/kardex/`)
```text
src/features/kardex/
├── api/
│   └── kardex.api.ts                     # GET /kardex/vehicles, /by-plate, /drivers, /by-driver (+ exports PDF en Fase 3)
├── types/
│   └── kardex.types.ts                   # VehicleKardex*, DriverKardex*, filtros y respuestas exactas
├── lib/
│   └── kardex-labels.ts                  # Traducciones en español y variantes Badge (9 tipos Vehículo, 7 tipos Conductor, changedField)
├── components/
│   ├── KardexSectionTabs.tsx             # Selector pill/tabs: Vehículos | Conductores (bg-[var(--action-primary-bg)])
│   ├── KardexEvidenceModal.tsx           # Modal (<dialog>) comparador Antes vs Después (fotos vehículo / documentos CI sin cachear)
│   ├── VehicleKardexTable.tsx            # Tabla desktop (caption sr-only, scope="col") + tarjetas móvil (md:hidden)
│   └── DriverKardexTable.tsx             # Tabla desktop + tarjetas móvil con visor de documentos CI (signedUrl directa)
└── pages/
    ├── VehicleKardexListPage.tsx         # /kardex/vehicles (Global + buscador rápido a ficha por placa)
    ├── VehicleKardexDetailPage.tsx       # /kardex/vehicles/:plate (Ficha resumen + bloque obsidiana asignación actual + historial)
    ├── DriverKardexListPage.tsx          # /kardex/drivers (Global + filtro dedicado "Historial por Móvil" + buscador por CI)
    └── DriverKardexDetailPage.tsx        # /kardex/drivers/:driverId y /kardex/drivers/by-ci (por driverId o ciNumber + ciComplement)
```

#### Catálogo de Tipos de Movimiento (UI en Español)
- **Vehículos (9):** `ENTRY` (*Alta*), `EXIT` (*Baja*), `SWAP` (*Cambio definitivo*), `TEMP_REPLACEMENT` (*Reemplazo temporal*), `RETURN_TO_PRIMARY` (*Retorno a titular*), `MOBILE_NUMBER_CHANGE` (*Cambio de móvil*), `VEHICLE_EDIT` (*Edición de datos*), `PHOTO_UPDATE` (*Actualización de foto*), `PLATE_VERIFICATION_CHANGE` (*Verificación de placa*).
- **Conductores (7):** `ENTRY` (*Entrada*), `EXIT` (*Salida*), `SWAP` (*Intercambio*), `MOBILE_NUMBER_CHANGE` (*Cambio de móvil*), `DRIVER_EDIT` (*Edición de datos*), `DOCUMENT_UPDATE` (*Foto de CI*), `VERIFICATION_CHANGE` (*Verificación CI*).

#### Navegación, Rutas y Accesos Directos
- `src/ui/templates/AdminShell.tsx`:
  - Añadir 1 solo ítem en `ACTIVE_NAV`: `{ to: '/kardex', label: 'Kardex', icon: History, end: false }`.
  - Ocultar selector de sucursal superior en `/kardex/vehicles/*` y `/kardex/drivers/*` (vistas individuales); mantenerlo visible en `/kardex/vehicles` y `/kardex/drivers`.
- `src/App.tsx`:
  - `/kardex` → `<Navigate to="/kardex/vehicles" replace />`
  - `/kardex/vehicles`, `/kardex/vehicles/:plate`
  - `/kardex/drivers`, `/kardex/drivers/by-ci`, `/kardex/drivers/:driverId`
- **Accesos directos (`Buscar Kardex` con icono `History`):**
  - `src/features/vehicles/pages/VehiclesListPage.tsx` y `VehicleDetailPage.tsx` → `/kardex/vehicles/${encodeURIComponent(plate)}`
  - `src/features/drivers/pages/DriversListPage.tsx` y `DriverDetailPage.tsx` → `/kardex/drivers/${driver.id}`

#### Criterios de Aceptación (`TAXI-5` — 7/7)
- [ ] Sidebar agrega único botón `Kardex` (icono `History`) que abre `/kardex/vehicles` y alterna entre `Vehículos` y `Conductores` con selector pill/tabs.
- [ ] Kardex Global de Vehículos consume `GET /kardex/vehicles` con filtros (`branchId` para `ADMIN`, `plate`, `brandModel`, `reason`, `movementType` en español, `fromDate`/`toDate`) y `CursorPaginationBar`.
- [ ] Kardex Individual de Vehículo consume `GET /kardex/vehicles/by-plate`, muestra resumen, bloque obsidiana de asignación actual (o *Sin móvil asignado*), `Modal` comparador de fotos (`previousPhoto`/`newPhoto`) y manejo de errores `400`/`403`/`404` en español.
- [ ] Kardex Global de Conductores consume `GET /kardex/drivers` con `search`, filtro dedicado *Historial por Móvil* (`mobileNumber`), `movementType` en español, rango de fechas y `Modal` de documentos CI usando `signedUrl` sin cachear (`staleTime: 0`).
- [ ] Kardex Individual de Conductor consume `GET /kardex/drivers/by-driver` por `driverId` y por `ciNumber` (+ `ciComplement` opcional), mostrando resumen con `Avatar` y asignación actual.
- [ ] Tablas y vistas de detalle de Vehículos y Conductores incluyen botón `Buscar Kardex` hacia el kardex individual correspondiente.
- [ ] Cumplimiento estricto de `AGENTS.md`, Atomic Design, `tokens.css` (0 hex), Light/Dark, responsive y build limpio.

---

### Fase 3 — `TAXI-12`: Exportación a PDF para Kardex de Vehículos y Conductores

#### Implementación Técnica
1. **Soporte binario en `src/lib/api-client.ts`:**
   - Añadir `apiDownloadBlob(path: string, fallbackFilename: string)` reutilizando Bearer JWT + auto-refresh ante `401`.
   - En `!response.ok`: leer `await response.text()` → `JSON.parse()` para extraer `message` y lanzar `ApiError` en español (ej. rango > 93 días, > 5,000 filas o `branchId` faltante).
   - Extraer `filename` desde `Content-Disposition` (con fallback local) y leer `X-Export-Row-Count`.
   - Añadir helper `triggerBlobDownload(blob, filename)` usando `URL.createObjectURL(blob)` + limpieza con `URL.revokeObjectURL`.
2. **Métodos en `src/features/kardex/api/kardex.api.ts`:**
   - `exportVehiclesPdf(params)` → `GET /api/v1/kardex/vehicles/export/pdf`
   - `exportDriversPdf(params)` → `GET /api/v1/kardex/drivers/export/pdf`
3. **Botón `Exportar PDF` en las 4 vistas de Kardex:**
   - Estado de carga (`disabled` + `Loader2` spinner) mientras se genera el PDF.
   - En vistas globales con rol `ADMIN` y *"Todas las sucursales"* (`selectedBranchId === null`): advertir claramente con `toast.warning` que debe seleccionar una sucursal específica para generar el reporte.
   - En vistas individuales: enviar `plate` (vehículo) o `driverId` / `ciNumber` + `ciComplement` (conductor) + `fromDate`/`toDate` opcionales (rango libre).

#### Criterios de Aceptación (`TAXI-12` — 6/6)
- [ ] Botón `Exportar PDF` en Kardex Global de Vehículos enviando filtros activos (`branchId` obligatorio para `ADMIN`, `brandModel`, `reason`, `movementType`, `fromDate`, `toDate`).
- [ ] Botón `Exportar PDF` en Kardex Individual de Vehículo enviando `plate` (+ `fromDate`/`toDate` opcionales).
- [ ] Botón `Exportar PDF` en Kardex Global / Historial por Móvil de Conductores enviando filtros activos (`branchId` obligatorio para `ADMIN`, `mobileUnitId`, `mobileNumber`, `movementType`, `search`, `fromDate`, `toDate`).
- [ ] Botón `Exportar PDF` en Kardex Individual de Conductor enviando `driverId` (o `ciNumber` + `ciComplement`) y `fromDate`/`toDate` opcionales.
- [ ] Descarga binaria correcta (`Blob` + Bearer JWT), respetando `Content-Disposition` y mostrando spinner/disabled durante la generación.
- [ ] Manejo de errores `400`/`403`/`404` parseando el `Blob`/texto de error a JSON para mostrar el mensaje en español en toast.

---

### Fase 4 — `TAXI-9`: Calendario de Turnos y Roles (`/shifts` y `/mobile-groups`)

#### Estructura del Módulo (`src/features/shifts/`)
```text
src/features/shifts/
├── api/
│   └── shifts.api.ts                      # GET/POST/PATCH templates, GET calendar, POST generate, CRUD assignments, GET current
├── types/
│   └── shift.types.ts                     # ShiftTemplateView, ShiftAssignmentView, GenerateShiftSchedulePayload, etc.
├── lib/
│   ├── shift-calendar.utils.ts            # Cálculo de rangos (Mes/Semana/Agenda, máx. 93 días) y expansión multi-día (shiftDate..endDate)
│   └── shift-export.ts                    # Exportar Excel/CSV (UTF-8 BOM) + Imprimir/PDF (@media print) del rango visible
├── components/
│   ├── ActiveShiftBanner.tsx              # Bloque Bento obsidiana con turno activo en vivo (GET /shifts/current)
│   ├── ShiftTemplatesBar.tsx              # Barra de plantillas activas (Mañana, Tarde, Noche con horario y color) + botón Configurar
│   ├── ShiftTemplateModal.tsx             # Modal (<dialog>) crear/editar plantilla (nombre, HH:mm, color #RRGGBB, modo, activo)
│   ├── ShiftGenerateModal.tsx             # Modal (<dialog>) rotación automática (rango, overwrite, orden/grupo inicial Día/Tarde, alternancia, bloque Noche)
│   ├── ShiftAssignmentModal.tsx           # Modal (<dialog>) crear/editar/eliminar celda manual (GROUP vs MOBILE_RANGE, notas <= 255, manejo 400/409)
│   ├── ShiftsMonthView.tsx                # Grilla mensual desktop con chips de color, displayLabel y continuidad visual multi-día
│   ├── ShiftsWeekView.tsx                 # Vista semanal por columnas diarias
│   └── ShiftsAgendaView.tsx               # Vista cronológica óptima para móvil y consulta rápida
└── pages/
    └── ShiftsPage.tsx                     # /shifts (contexto sucursal, cabecera Bento, FilterPills Mes|Semana|Agenda, acciones rápidas)
```

#### Navegación, Reutilización y Reglas Clave
- `src/ui/templates/AdminShell.tsx`: añadir `{ to: '/shifts', label: 'Turnos', icon: CalendarClock, end: false }` en `ACTIVE_NAV`.
- `src/App.tsx`: añadir ruta lazy `/shifts` → `ShiftsPage`.
- `src/features/mobile-units/api/mobile-units.api.ts`: reutilizar `listGroups()` / `createGroup()` y agregar `updateGroup(id, { name, isActive })` sin duplicar servicio.
- **Grupos flexibles:** nunca pedir ni enviar `rangeStart`/`rangeEnd` al crear o editar grupos; renderizar `displayLabel` tal como lo devuelve el backend (ej. `"Mañana: Grupo A"`).
- **Alcance de sucursal (`useBranch`):** si `ADMIN` tiene *"Todas las sucursales"* (`selectedBranchId === null`), mostrar estado vacío claro invitando a seleccionar una sucursal en la barra superior; para `BRANCH_ADMIN` cargar automáticamente su sucursal.

#### Criterios de Aceptación (`TAXI-9` — 8/8)
- [ ] Barra superior de resumen con plantillas activas (Mañana, Tarde, Noche con horario y color) y modal de edición vía `PATCH /shifts/templates/:id` (y creación `POST /shifts/templates`).
- [ ] Calendario interactivo con vistas `Mes`, `Semana` y `Agenda` consumiendo `GET /shifts/calendar`, mostrando `displayLabel`, color y eventos multi-día (`shiftDate`..`endDate`) cuando cruzan medianoche.
- [ ] Modal de Generación Automática (`POST /shifts/generate`) con rango de fechas, sobrescribir/respetar existentes, orden/grupo inicial de Día/Tarde (con alternancia de ciclos) y bloque nocturno (`minMobileNumber`, `maxMobileNumber`, `blockSize`, `startNumber`).
- [ ] Gestión manual al hacer clic en día o evento: crear (`POST /shifts/assignments`), editar (`PATCH /shifts/assignments/:id`) y eliminar (`DELETE /shifts/assignments/:id`) con manejo de errores `400`/`409` en español.
- [ ] Indicador de turno activo actual (`GET /shifts/current`) y botón **Exportar** (PDF / Excel) del mes o rango visible.
- [ ] Sidebar con acceso `Turnos` (`/shifts`) integrado al selector de sucursal superior y reutilizando `/mobile-groups` sin duplicar servicios.
- [ ] Cumplimiento estricto de `AGENTS.md`, Atomic Design (`src/ui/` + `src/features/shifts/`), `tokens.css` (0 hex salvo color de plantilla), Light/Dark, responsive, sin jerga técnica y build limpio.
- [ ] Respeto al modo de grupos flexibles: sin pedir/enviar `rangeStart`/`rangeEnd`, mostrando `displayLabel` del backend.

---

## 5. Checklist de Verificación por Fase (Puerta de Calidad)

Antes de mover cada HU a `in-review` en Aloja Kanban:

1. **Compilación limpia:**
   ```bash
   cd frontend-Panel_Admin
   npx tsc -b
   npx vite build
   ```
2. **Auditoría estática (`AGENTS.md` + `web-design-guidelines`):**
   - 0 hex hardcodeados en `src/ui/` y `src/features/` (salvo color de plantilla en `shifts`).
   - 0 `<select>` o `<input type="date">` nativos.
   - 0 términos técnicos expuestos en textos visibles al usuario.
   - Tablas con `<caption className="sr-only">` y `scope="col"`, buscadores dentro de `<search>`, inputs `text-base sm:text-[14px]`.
3. **Verificación funcional y visual:**
   - Probado con `ADMIN` (cambiando sucursal y en *Todas las sucursales*) y con `BRANCH_ADMIN`.
   - Revisión visual en **Modo Claro**, **Modo Oscuro**, **Desktop** y **Móvil**.
4. **Cierre de HU:**
   - Commit atómico en `develop` (o rama de feature) y `aloja stories move <CODE> in-review --json`.
