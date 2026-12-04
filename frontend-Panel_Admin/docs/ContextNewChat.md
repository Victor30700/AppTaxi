# Contexto de Traspaso para Nuevo Chat de IA — **AppTaxi** (`frontend-Panel_Admin`)

Lee este documento primero al iniciar una nueva conversación para continuar el trabajo sobre el frontend sin perder contexto ni romper decisiones de arquitectura o diseño.

---

## 1. Estado General del Monorepo

- **Ruta raíz:** `D:\scripts-csharp\Proyectos Dev Bossux\TaxiApp`
- **Workspaces (`package.json` raíz):** `shared` (`@taxiapp/shared`), `backend` (`@taxiapp/backend`), `frontend-Panel_Admin` (`@taxiapp/frontend`)
- **Marca visible actual en UI:** **`AppTaxi`** (`VITE_APP_NAME="AppTaxi"` en `frontend-Panel_Admin/.env` y `.env.example`)
- **Comandos clave desde la raíz:**
  - Backend (NestJS + Swagger en `http://localhost:3000/docs`, API en `http://localhost:3000/api/v1`): `npm run dev:backend`
  - Frontend (Vite en `http://localhost:5173`): `npm run dev:frontend`
  - Compilar todo el monorepo: `npm run build`
  - Compilar solo frontend: `npm run build:frontend`
- **Entorno `.env` ya sincronizado:**
  - `backend/.env` actualizado al nuevo backend (schema `taxiapp`, buckets `avatars`, `driver-documents`, `vehicles`, Supabase Auth + Redis).
  - `frontend-Panel_Admin/.env` configurado con `VITE_API_BASE_URL=http://localhost:3000/api/v1` y `VITE_APP_NAME="AppTaxi"`.
  - **Aviso de seguridad:** `Instrucciones-Agents/chat.md` contiene credenciales reales de prueba y `Instrucciones-Agents/` **no** está en `.gitignore`; evitar subirlo a Git.

---

## 2. Verdad de Contratos del Backend (`backend/docs/`)

El backend evolucionó de un diseño multi-tenant antiguo a **Single-Instance Multi-Branch (Sucursales Departamentales en Bolivia)**:

- **NO existe** header `x-tenant-id` ni roles `SUPERADMIN`/`TENANT_ADMIN`.
- **Roles reales:** `ADMIN` (global sobre las 9 sucursales, envía `branchId` en query/body), `BRANCH_ADMIN` (acotado automáticamente a su sucursal por el JWT), `DRIVER` y `PASSENGER` (roles móviles — **bloqueados** en el panel web por `AuthContext`).
- **`ValidationPipe` estricto (`whitelist: true, forbidNonWhitelisted: true`):** nunca enviar campos extra o `undefined` en `POST`/`PATCH` (usar `cleanPayload()` en `src/lib/api-client.ts`; nunca enviar `branchId` en `PATCH` ni `brandId` en `POST`/`PATCH /vehicles`, ya que el backend deduce `brandId` desde `modelId`).
- **Diferencia crítica de enums de afiliación:**
  - En `drivers`: `SOCIO_TITULAR | INQUILINO | ASALARIADO`.
  - En `partners` y `mobile-units`: `SOCIO | INQUILINO`.
- **`mobileTypeId` es UUID único** (no arreglo).
- **Titularidad de móviles (`mobile-units`):** soporta 3 modos: conductor propietario (`driverIsOwner: true`), socio externo (`ownerPartnerId`) u otro conductor registrado (`ownerDriverId`), mutuamente excluyentes.
- **Teléfonos en Bolivia:** código país default `"+591"` y número nacional de **8 dígitos iniciando en `5`, `6` o `7`**.
- **Signed URLs privadas (CI de conductor):** duran **300 s** (`driver-documents`). En `DriverDetailPage.tsx` se usa `staleTime: 180_000` y `ImageDropzone` ofrece botón de refresco en caso de expiración. Además `DriverDetailPage.tsx` muestra el estado de cuota diaria (`dailyQuotaPaidUntil`).
- **Paginación por cursor y DTOs livianos (PR #2 de `origin/main`):** `GET /drivers`, `GET /partners`, `GET /vehicles` y `GET /mobile-units` devuelven `{ data, pagination: { limit, nextCursor, hasMore } }` (`limit` 1..100, default 25) con DTOs optimizados para tabla (`DriverListItemView`, `VehicleListItemView`, `MobileUnitListItemView`) y paginación integrada con `useCursorPagination` + `CursorPaginationBar`.
- **Optimización automática de imágenes:** el backend convierte los uploads (`avatars`, `driver-ci`, `vehicle-photo`) a WebP con Sharp.

---

## 3. Qué Está 100% Implementado (Fases 1 a 6 Completas)

Todas las pantallas administrativas correspondientes a los 9 módulos documentados en `backend/docs/` están implementadas, tipadas, conectadas en vivo y con code splitting (`React.lazy` + `manualChunks` en `vite.config.ts`, build limpio sin advertencias de tamaño ni chunks circulares).

| Ruta | Página / Componente | Endpoints conectados |
| :--- | :--- | :--- |
| `/login` | `features/auth/pages/LoginPage.tsx` | `POST /auth/login`, `GET /health` |
| `/` | `features/dashboard/pages/HomePage.tsx` + `FleetTelemetryCard.tsx` | `GET /mobile-units`, `GET /drivers`, `GET /vehicles`, `GET /partners`, `GET /branches`, `GET /health` |
| `/profile` | `features/auth/pages/ProfilePage.tsx` | `GET /auth/me`, `PATCH /users/me`, `POST /uploads/profile-avatar` |
| `/branches` | `features/branches/pages/BranchesPage.tsx` + modales | `GET/POST /branches`, `GET /catalogs/bolivia-departments`, `POST /users/branch-admins`, `PATCH /users/:id/status` |
| `/drivers`, `/drivers/new`, `/drivers/:id`, `/drivers/:id/edit` | `DriversListPage`, `DriverFormPage`, `DriverDetailPage` | `GET/POST/PATCH /drivers`, `PATCH /drivers/:id/verify`, `POST /uploads/profile-avatar?targetUserId=`, `POST /uploads/driver-ci/:id/:side`, `PATCH /users/:id/status` |
| `/partners` | `PartnersListPage` + `PartnerFormModal` *(reutilizable)* | `GET/POST/PATCH /partners` |
| `/vehicles`, `/vehicles/new`, `/vehicles/:id`, `/vehicles/:id/edit` | `VehiclesListPage`, `VehicleFormPage`, `VehicleDetailPage`, `VehicleCatalogModal` | `GET/POST /vehicle-brands`, `GET/POST /vehicle-models`, `GET/POST/PATCH /vehicles`, `POST /uploads/vehicle-photo/:id/:tag` (6 tags: `FRONT`, `PLATE`, `BACK`, `SIDE_LEFT`, `SIDE_RIGHT`, `INTERIOR`) |
| `/mobile-units`, `/mobile-units/new`, `/mobile-units/:id`, `/mobile-units/:id/edit` | `MobileUnitsListPage`, `MobileUnitFormPage`, `MobileUnitDetailPage` *(imprimible `@media print`)*, `MobileCatalogsModal` | `GET/POST /mobile-groups`, `GET/POST /mobile-types`, `GET /mobile-units/available-numbers`, `GET/POST/PATCH /mobile-units` |

### Infraestructura transversal implementada
- **`src/lib/api-client.ts`:** inyección automática de `Authorization: Bearer`, cola/lock único de auto-refresh (`POST /auth/refresh-token`) ante `401`, normalización `ApiError` y `cleanPayload()`.
- **`src/context/AuthContext.tsx`:** hidratación en recarga vía `/auth/me`, bloqueo estricto de `DRIVER`/`PASSENGER`.
- **`src/context/BranchContext.tsx`:** selector interactivo global en Topbar para `ADMIN` (`Todas las sucursales` o sucursal específica, persistido en `taxiapp_selected_branch_id`) y alcance fijo para `BRANCH_ADMIN`.
- **`src/context/ThemeContext.tsx`:** Modo Claro y Modo Oscuro persistido en `taxiapp_theme` con script anti-flash en `index.html`.
- **`src/components/layout/AdminLayout.tsx` + `GlobalSearchBar.tsx`:**
  - Sidebar flotante oscuro (`74px` → `248px`): despliegue suave al pasar el ratón (flotando sobre el contenido, **sin empujar el layout**), íconos anclados sin salto lateral y botón estacionario interno de `44px` (`Fijar menú` / `Plegar menú`, guardado en `taxiapp_sidebar_pinned`).
  - Buscador global `Ctrl+K` en el Topbar consultando móviles, conductores y vehículos en paralelo.

---

## 4. Decisiones de Diseño y Gusto del Usuario (MUY IMPORTANTE)

1. **Estética obligatoria: "Apple Frosted Glass × Taxi Gold & Carbon Obsidian"** (referencias `image1OScuro.png` y `image2Claro.png`).
   - **Prohibido cajas opacas planas grises.** Todas las tarjetas, dropdowns y modales usan las clases de material de `src/index.css`: `.glass-panel`, `.glass-panel-elevated`, `.glass-modal`, `.glass-panel-warm`, `.glass-pill`, `.glass-sidebar`.
   - **Modo Claro calibrado con transparencia real:** base `#ECEEE9`, opacidad `0.46–0.72`, `saturate(205%)`, doble borde especular Apple y `--modal-scrim` ligero (`rgba(17,22,19,0.24)` + `blur 3px`) para que el fondo se trasluzca esmerilado detrás de los modales.
   - **Sobriedad en Modo Oscuro (cero exceso colorido/neón):** reservar el **Amarillo Taxi `#F5C518`** para focos y CTAs principales; evitar fondos con múltiples manchas neón exageradas.
2. **Ícono de marca (`BrandMark.tsx`):** Taxi vectorial negro/amarillo oro que invierte su paleta al alternar entre Modo Claro (insignia dorada + taxi negro) y Modo Oscuro (insignia obsidiana con borde dorado + taxi amarillo luminoso).
3. **Pantalla `/login` (`LoginPage.tsx`):** Monolito central único imponente (`max-w-[540px]`, `.glass-modal`, `34px` título, inputs `48px`, CTA `52px`) sobre escenario monocromático con luz cenital y anillos concéntricos hairline (el usuario rechazó explícitamente el login dividido en 2 tarjetas y el colorido excesivo).
4. **Dashboard (`/`):** **Cero datos inventados.** Incluye `FleetTelemetryCard.tsx` (anillo radial multi-segmento interactivo con pestañas `Flota`, `Verificación CI` y `Móviles y Socios`).
5. **Forma de trabajo preferida por el usuario:**
   - Ir **por partes / fases** (primero documentar el plan en `docs/plan-de-trabajo.md`, luego implementar y verificar build/QA).
   - Skills de diseño globales ya instaladas para futuras mejoras UI: `apple-design`, `web-design-guidelines`, `ui-ux-pro-max`, `impeccable`, `frontend-design`.

---

## 5. Pendientes Reales y Brechas del Backend

### QA de escritura pendiente en UI
- Las pruebas de **lectura live (`GET`)** contra `localhost:3000` pasaron en todas las fases (`auth`, `health`, `branches`, `catalogs`, `drivers`, `partners`, `vehicles`, `mobile-units`).
- En `plan-de-trabajo.md` (Pasos `3.6`, `4.7` y `5.7`) quedaron sin `[x]` únicamente las **pruebas de escritura** (crear registros, subir fotos de CI/vehículos, aprobar/suspender, desactivar móvil) porque se evitó ensuciar la BD real de Supabase con datos de prueba sin autorización explícita.

### Funcionalidades a la espera de nuevos endpoints en Backend
1. `GET /api/v1/users/branch-admins` (listado histórico de admins de sucursal; hoy `/branches` muestra los creados en sesión + `UserStatusDialog`).
2. `PATCH /api/v1/branches/:id` (edición / activación de sucursales).
3. Módulo de **Kardex** (conductores, vehículos y líneas titulares).
4. Módulo de **Viajes, Tarifas, Ingresos y Radar GPS en Tiempo Real** (Socket.io / Redis) para sumar gráficas de viajes al Dashboard.
5. **Paginación por cursor (`nextCursor`):** ya implementada para `drivers`, `partners`, `vehicles` y `mobile-units` (pendiente si a futuro agregan conteo total `total` en backend).
6. **Worker OCR automático** de CI y Placas (`backend/docs/mejoras/verificacion-ci-automatica.md`).
7. **Migraciones de BD PR #2 (`004`–`007`):** recordar verificar que las migraciones `004` a `007` de `backend/src/infrastructure/database/migrations/` estén aplicadas en Supabase.

---

## 6. Documentación de Referencia Rápida

- [README.md](./README.md) — Índice general y entorno local
- [arquitectura.md](./arquitectura.md) — Estructura exacta de `frontend-Panel_Admin/src/`
- [sistema-diseno.md](./sistema-diseno.md) — Tokens, materiales Apple Glass y componentes UI
- [mapa-backend-frontend.md](./mapa-backend-frontend.md) — Mapeo 1:1 con `backend/docs/` y brechas
- [plan-de-trabajo.md](./plan-de-trabajo.md) — Fases 1 a 6 cerradas y checklists QA
- Especificaciones detalladas: [modulos/auth-y-sucursales.md](./modulos/auth-y-sucursales.md), [modulos/conductores-y-socios.md](./modulos/conductores-y-socios.md), [modulos/vehiculos-y-moviles.md](./modulos/vehiculos-y-moviles.md)
