# Arquitectura Frontend — **AppTaxi** (`frontend-Panel_Admin` / `@taxiapp/frontend`)

Este documento refleja la arquitectura técnica implementada en el panel administrativo sobre **React 19 + Vite 6 + TypeScript 5.7 + Tailwind CSS v4**.

---

## 1. Dependencias Instaladas

| Paquete | Propósito |
| :--- | :--- |
| `react-router-dom` | Enrutamiento declarativo con `React.lazy` + `Suspense` y guards por sesión/rol. |
| `@tanstack/react-query` | Caché de servidor, invalidación cruzada tras mutaciones y búsquedas asíncronas. |
| `react-hook-form` + `zod` (v4) + `@hookform/resolvers` | Validación cliente estricta alineada a `ValidationPipe (forbidNonWhitelisted: true)`. |
| `lucide-react` | Iconografía uniforme (`strokeWidth={1.75}`). |
| `tailwindcss` + `@tailwindcss/vite` | Utilidades sobre tokens CSS Apple Frosted Glass (Modo Claro y Modo Oscuro). |
| `sonner` | Notificaciones toast adaptadas automáticamente al tema activo. |

---

## 2. Estructura Actual de Carpetas (`frontend-Panel_Admin/src/`)

```text
frontend-Panel_Admin/
├── docs/                          # Documentación, diseño, plan de trabajo y ContextNewChat.md
├── .env / .env.example            # VITE_API_BASE_URL, VITE_APP_NAME="AppTaxi"
├── index.html                     # Fuente Inter + script anti-flash de tema (taxiapp_theme)
├── package.json                   # @taxiapp/frontend
└── vite.config.ts                 # Plugin React + Tailwind v4 + manualChunks (react/form/icons)
└── src/
    ├── main.tsx                   # QueryClientProvider -> ThemeProvider -> AuthProvider -> BranchProvider -> BrowserRouter
    ├── index.css                  # Tokens Apple Frosted Glass (Light + Dark), .glass-modal y @media print
    ├── App.tsx                    # Rutas lazy-loaded (React.lazy + Suspense) + Toaster
    ├── vite-env.d.ts              # Tipado de import.meta.env
    │
    ├── config/
    │   └── env.ts                 # Lectura de VITE_API_BASE_URL y VITE_APP_NAME
    │
    ├── hooks/
    │   └── useDebounce.ts         # Debounce reutilizable (300 ms)
    │
    ├── types/                     # Contratos TypeScript 1:1 con backend/docs/
    │   ├── auth.types.ts
    │   ├── branch.types.ts
    │   ├── driver.types.ts
    │   ├── partner.types.ts
    │   ├── vehicle.types.ts
    │   └── mobile-unit.types.ts
    │
    ├── lib/
    │   ├── api-client.ts          # Wrapper fetch con Bearer JWT, lock de refresh-token en 401 y cleanPayload()
    │   ├── cn.ts                  # Utilidad ligera para combinar clases CSS
    │   ├── formatters.ts          # Formateo de fechas es-BO, roles, estados, afiliaciones y 6 tags de vehículo
    │   └── validators.ts          # Esquemas Zod v4 (login, perfil, sucursales, conductores >=18, socios, vehículos, móviles)
    │
    ├── context/
    │   ├── AuthContext.tsx        # Sesión, hidratación /auth/me, filtro estricto ADMIN/BRANCH_ADMIN
    │   ├── BranchContext.tsx      # Listado GET /branches y sucursal activa (global para ADMIN, fija para BRANCH_ADMIN)
    │   └── ThemeContext.tsx       # Modo Claro / Modo Oscuro persistido en localStorage (taxiapp_theme)
    │
    ├── components/
    │   ├── layout/
    │   │   ├── AdminLayout.tsx    # Sidebar flotante hover + botón Fijar/Plegar (taxiapp_sidebar_pinned) + Topbar con selector de sucursal
    │   │   └── GlobalSearchBar.tsx # Buscador global Ctrl+K en Topbar (móviles, conductores y vehículos)
    │   ├── guards/
    │   │   ├── ProtectedRoute.tsx # Exige sesión activa
    │   │   ├── PublicOnlyRoute.tsx # Evita entrar a /login con sesión activa
    │   │   └── RoleGuard.tsx      # Restricción por roles
    │   └── ui/                    # Biblioteca Apple Frosted Glass
    │       ├── AsyncCombobox.tsx  # Autocomplete server-side (?search=&limit=20)
    │       ├── Badge.tsx
    │       ├── BrandMark.tsx      # Ícono vectorial de Taxi negro/amarillo adaptable Claro/Oscuro
    │       ├── Button.tsx
    │       ├── Card.tsx           # Variantes glass | elevated | warm
    │       ├── ImageDropzone.tsx  # Drag & drop <= 5 MB, zoom lightbox y refresco Signed URLs
    │       ├── Input.tsx
    │       ├── Modal.tsx          # Ventana .glass-modal sobre --modal-scrim ligero
    │       ├── Select.tsx
    │       ├── ThemeToggleButton.tsx
    │       └── index.ts
    │
    └── features/
        ├── auth/                  # LoginPage (monolítico sobrio), ProfilePage, api/auth.api.ts, hooks/useHealthQuery.ts
        ├── dashboard/             # HomePage (Dashboard operativo real) + FleetTelemetryCard (anillo radial interactivo)
        ├── branches/              # BranchesPage, CreateBranchModal, CreateBranchAdminModal, UserStatusDialog, api/branches.api.ts
        ├── drivers/               # DriversListPage, DriverFormPage, DriverDetailPage (CI privado + Verify), api/drivers.api.ts
        ├── partners/              # PartnersListPage, PartnerFormModal (reutilizable), api/partners.api.ts
        ├── vehicles/              # VehiclesListPage, VehicleFormPage, VehicleDetailPage (6 fotos), VehicleCatalogModal, api/vehicles.api.ts
        └── mobile-units/          # MobileUnitsListPage, MobileUnitFormPage, MobileUnitDetailPage (imprimible), MobileCatalogsModal, api/mobile-units.api.ts
```

---

## 3. Flujo de Autenticación y Renovación de Sesión

1. **Login (`POST /api/v1/auth/login`):**
   - Acepta `identifier` (email o celular de 8 dígitos / `+591...`) y `password`.
   - **Regla del Panel Web:** Solo se permite el ingreso a roles `ADMIN` y `BRANCH_ADMIN`. Si responde `DRIVER` o `PASSENGER`, se cierra sesión inmediatamente y se muestra aviso *"Esta cuenta corresponde a la aplicación móvil"*.
   - Almacena `accessToken` y `refreshToken` (en `localStorage` o almacenamiento controlado por `AuthContext`).
2. **Hidratación al recargar (`GET /api/v1/auth/me`):**
   - Al montar la app con token guardado, consulta `/auth/me` para validar estado `ACTIVE`, rol y `branch`.
3. **Renovación automática (`POST /api/v1/auth/refresh-token`):**
   - Si cualquier petición devuelve `401 UNAUTHORIZED`, el `api-client` intenta **una única vez** renovar con `refreshToken` (usando una promesa compartida/cola para evitar múltiples refresh simultáneos).
   - Si el refresh funciona, reintenta la petición original. Si falla, limpia sesión y redirige a `/login`.

---

## 4. Control de Alcance por Rol (`ADMIN` vs `BRANCH_ADMIN`)

| Capacidad | `ADMIN` (Global) | `BRANCH_ADMIN` (Sucursal) |
| :--- | :--- | :--- |
| Selector de sucursal en Topbar | Habilitado (`Todas las sucursales` o una específica) | Fijo (solo lectura, muestra su `branch.name`) |
| Crear sucursales (`POST /branches`) | Sí | Oculto / bloqueado |
| Crear `BRANCH_ADMIN` (`POST /users/branch-admins`) | Sí | Oculto / bloqueado |
| Alta de conductores, socios, vehículos, móviles | Debe enviar `branchId` explícito | El backend asigna su `branchId` automáticamente |
| Cambiar estado de usuario (`PATCH /users/:id/status`) | Sobre `BRANCH_ADMIN`, `DRIVER`, `PASSENGER` (no a sí mismo) | Solo sobre `DRIVER` de su sucursal |
| Gestión de catálogos (marcas, modelos, grupos, tipos) | Sí | Sí |

---

## 5. Manejo de Errores de API y Validación

El backend devuelve códigos consistentes (`BAD_REQUEST`, `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `FORBIDDEN_SCOPE`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_SERVER_ERROR`).

El `api-client.ts` normalizará toda respuesta de error a una clase `ApiError`:

```ts
export interface ApiErrorPayload {
  statusCode: number;
  code?: string;
  message: string | string[];
}
```

- `400 BAD_REQUEST / VALIDATION_ERROR`: muestra mensajes de validación debajo del campo o en alerta de formulario.
- `403 FORBIDDEN / FORBIDDEN_SCOPE`: muestra alerta clara de permisos / alcance de sucursal.
- `409 CONFLICT`: resalta duplicidad (celular, email, CI, placa, número de móvil o entidad ya asignada).
- **Limpieza de payloads:** antes de enviar `POST`/`PATCH`, eliminar claves vacías opcionales (`""` o `undefined`) para cumplir estrictamente con `forbidNonWhitelisted: true` y los validadores de NestJS.

---

## 6. Imágenes, Uploads y Signed URLs (300 s)

- **Validación cliente previa a subir:** únicamente `image/jpeg`, `image/png`, `image/webp` y tamaño máximo `5 MB` (evita rechazos innecesarios del servidor).
- **Buckets públicos (`avatars`, `vehicles`):** devuelven URL pública persistente.
- **Bucket privado (`driver-documents` — CI anverso/reverso):**
  - El backend devuelve Signed URLs válidas por **300 segundos (5 minutos)** en `GET /drivers`, `GET /drivers/:id` y `POST /uploads/driver-ci/:driverId/:side`.
  - **Regla en React Query:** configurar `staleTime` menor a 4 minutos (ej. `180_000 ms`) en el detalle de conductor y ofrecer botón de recarga si una imagen falla (`onError`) para solicitar una nueva URL firmada.

---

## 7. Sincronización con `@taxiapp/shared`

Actualmente `shared/src/index.ts` contiene tipos heredados de la versión multi-tenant inicial (`Tenant`, `DriverDto` en español, `mobileTypeIds[]`).

- **Decisión recomendada en Fase 0:** Revisar junto al backend si `@taxiapp/shared` se actualizará con los nuevos DTOs en inglés (`BranchView`, `DriverView`, `VehicleView`, `MobileUnitView`) o si `frontend/src/types/` mantendrá los tipos de contrato exactos de la API REST v1 mientras se coordina la limpieza de `shared/` sin romper el build de `backend/`.
