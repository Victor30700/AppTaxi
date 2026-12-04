# Plan de Trabajo — Frontend Panel Admin (`frontend-Panel_Admin`)

Trabajaremos **de forma incremental (fase por fase)**, validando cada módulo contra el backend real (`http://localhost:3000/api/v1`) antes de pasar al siguiente.

---

## Mapa General de Fases (Visión Macro)

| Fase | Bloque Funcional | Estado |
| :--- | :--- | :--- |
| **Fase 1** | **Base UI (Claro/Oscuro) + Módulo Auth completo** (`/login`, refresh token, guards por rol, shell inicial, `/profile` y `/health`) | **Completada (QA verificado)** |
| **Fase 2** | **Sucursales (`branches`), Selector Global de Sucursal y Administradores de Sucursal (`branch-admins`)** | **Completada** |
| **Fase 3** | **Conductores (`drivers`), subida de Avatar + CI (anverso/reverso con Signed URLs) y Verificación Documental** | **Completada** |
| **Fase 4** | **Socios/Inquilinos (`partners`) y Vehículos (`vehicles`, cascada Marca → Modelo y 6 fotos etiquetadas)** | **Completada** |
| **Fase 5** | **Móviles (`mobile-units`: grupos A–Z, tipos, números disponibles, emparejamiento y ficha consolidada)** | **Completada** |
| **Fase 6** | **Dashboard Operativo (KPIs reales), Buscador Global (`Ctrl+K`), Code Splitting y Pulido Final** | **Completada** |

---

# Fase 1 — Base Visual (Claro/Oscuro) y Módulo Auth

**Referencia visual oficial:**
- **Modo Oscuro:** `image1OScuro.png` (lienzo obsidiana `#0B0E0D` con sutil resplandor verde-esmeralda ambiental, tarjetas oscuras mate con borde hairline, rail lateral flotante redondeado `#0A0C0B` y acentos en Amarillo Taxi `#F5C518`).
- **Modo Claro:** `image2Claro.png` (lienzo alabastro `#F6F6F3`, tarjetas blanco puro `#FFFFFF` con borde `#EAEAE6`, rail lateral oscuro flotante con ítem activo en Amarillo Taxi `#F5C518` y píldoras semánticas suaves).

**Contratos backend que cubre esta fase:**
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh-token`
- `GET /api/v1/auth/me`
- `PATCH /api/v1/users/me`
- `POST /api/v1/uploads/profile-avatar`
- `GET /api/v1/health`

---

## Paso 1.1 — Ajuste de Monorepo, Entorno y Dependencias Base

Antes de escribir vistas, aseguramos que la carpeta `frontend-Panel_Admin/` esté correctamente cableada en el monorepo y tenga únicamente las librerías necesarias.

- [x] Actualizar el workspace en `package.json` raíz (`"frontend-Panel_Admin"`) y `.gitignore` (`frontend-Panel_Admin/dist/`), y refrescar enlaces con `npm install`.
- [x] Crear `frontend-Panel_Admin/.env.example` y `frontend-Panel_Admin/.env`:
  ```env
  VITE_API_BASE_URL=http://localhost:3000/api/v1
  VITE_APP_NAME="Radio Movil Central"
  ```
- [x] Instalar dependencias base en `frontend-Panel_Admin`:
  - `react-router-dom` (rutas `/login`, `/`, `/profile`)
  - `@tanstack/react-query` (consultas `/auth/me` y `/health`, base para los módulos siguientes)
  - `react-hook-form`, `zod`, `@hookform/resolvers` (validación alineada a DTOs del backend)
  - `lucide-react` (iconografía `strokeWidth={1.75}`)
  - `sonner` (notificaciones toast)
  - `tailwindcss` + `@tailwindcss/vite` (estilado ágil sobre tokens CSS)

**Entregable:** `npm run build:frontend` compilando limpio con la nueva carpeta y dependencias.

---

## Paso 1.2 — Sistema de Tema Dual (`Light` / `Dark`) y Tokens Visuales

Establecer el lenguaje visual de `image1OScuro.png` y `image2Claro.png` desde el día 1 para que `/login` y el shell nazcan con la identidad final.

- [x] Configurar `src/index.css` con tokens semánticos para `[data-theme="light"]` y `[data-theme="dark"]`:
  - **Modo Oscuro (`image1OScuro.png`):** fondo `#0B0E0D` con halo radial verde bosque muy sutil (`rgba(22, 163, 74, 0.09)`), cards `#141817`, bordes `#232927`, inputs `#171C1A`, texto `#F3F4F6`, botón primario `#F5C518` con texto `#111311`.
  - **Modo Claro (`image2Claro.png`):** fondo `#F6F6F3`, cards `#FFFFFF`, bordes `#EAEAE6`, inputs `#FFFFFF` / `#F4F4F1`, texto `#111311`, rail lateral oscuro `#111311` con ítem activo en `#F5C518`.
  - Tipografía `Inter` (Google Fonts en `index.html`) + utilidad `tabular-nums` para teléfonos, fechas y métricas.
- [x] Crear `src/context/ThemeContext.tsx` con persistencia en `localStorage` (`taxiapp_theme`) y componente `ThemeToggleButton` (ícono Sol/Luna).
- [x] Crear solo los componentes UI primitivos necesarios para Auth:
  - `Button` (variantes: `primary` amarillo taxi, `secondary`, `ghost`, `danger` + estado `loading`)
  - `Input` (con label, ícono opcional, toggle de contraseña, estado de error)
  - `Card` y `Badge` (con punto indicador `•` en verde/ámbar/rojo)

**Entregable:** Tema Claro/Oscuro intercambiable en vivo y fiel a ambas imágenes de referencia.

---

## Paso 1.3 — Contratos Auth, Validadores y Cliente HTTP con Auto-Refresh

Construir la capa de comunicación con el backend evitando errores comunes (`forbidNonWhitelisted: true`, expiración de JWT).

- [x] Crear `src/config/env.ts` para leer `VITE_API_BASE_URL` y `VITE_APP_NAME`.
- [x] Crear `src/types/auth.types.ts`:
  - `UserRole`: `'ADMIN' | 'BRANCH_ADMIN' | 'DRIVER' | 'PASSENGER'`
  - `UserStatus`: `'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION'`
  - `AuthTokens`, `UserSummary`, `BranchSummary`, `AuthSessionResponse`, `AuthMeResponse`, `LoginPayload`, `UpdateMePayload`, `HealthResponse`.
- [x] Crear `src/lib/validators.ts`:
  - Validación de `identifier`: acepta email válido **o** celular boliviano (8 dígitos comenzando en 6/7 o formato E.164 `+591...`).
  - Validación de `password`: mínimo 6 caracteres.
  - Validación de imagen de avatar: `image/jpeg | image/png | image/webp` y `<= 5 MB`.
- [x] Crear `src/lib/api-client.ts`:
  - Inyecta `Authorization: Bearer <accessToken>` automáticamente.
  - Normaliza errores HTTP del backend a `ApiError` (`statusCode`, `code`, `message`).
  - **Auto-refresh en `401 UNAUTHORIZED`:** ejecuta `POST /api/v1/auth/refresh-token` usando una promesa compartida (evita múltiples refresh paralelos), guarda los nuevos tokens y reintenta la petición original una vez. Si el refresh falla, dispara cierre de sesión limpio.
  - Helper `cleanPayload()` para omitir claves vacías/no permitidas.
- [x] Crear `src/features/auth/api/auth.api.ts` con funciones tipadas para `login`, `refreshToken`, `getMe`, `updateMe`, `uploadOwnAvatar` y `getHealth`.

**Entregable:** Capa de red y tipos lista y desacoplada de la UI.

---

## Paso 1.4 — `AuthContext` y Protección de Rutas por Rol

Gestionar el ciclo de vida completo de la sesión en memoria y almacenamiento local.

- [x] Crear `src/context/AuthContext.tsx`:
  - Persiste `accessToken` y `refreshToken` en `localStorage`.
  - Al montar la aplicación: si existe token, consulta `GET /api/v1/auth/me` para validar sesión activa (`status === 'ACTIVE'`), rol y datos de `branch`.
  - **Regla de acceso al Panel Web:** solo se autoriza `ADMIN` y `BRANCH_ADMIN`. Si responde `DRIVER` o `PASSENGER`, rechaza el acceso con mensaje claro (*"Tu cuenta corresponde a la aplicación móvil de TaxiApp"*) y limpia tokens.
  - Expone `{ user, branch, isAuthenticated, isLoading, login, logout, refreshUser }`.
- [x] Crear guards en `src/components/guards/`:
  - `ProtectedRoute.tsx`: muestra loader limpio mientras hidrata `/auth/me`; si no hay sesión redirige a `/login` preservando la ruta destino.
  - `PublicOnlyRoute.tsx`: si ya existe sesión válida, redirige a `/`.
  - `RoleGuard.tsx`: listo para restringir vistas exclusivas de `ADMIN` en fases siguientes.

**Entregable:** Sesión persistente al recargar, renovación automática y bloqueo seguro de roles móviles.

---

## Paso 1.5 — Pantalla de Inicio de Sesión (`/login`)

Diseñar `/login` como puerta de entrada coherente con `image1OScuro.png` y `image2Claro.png` (nada genérico ni desconectado del dashboard).

- [x] **Estructura visual (Split Layout en desktop, 1 columna limpia en móvil):**
  - **Panel Izquierdo (Identidad visual oscura constante — estética `image1OScuro.png`):**
    - Fondo obsidiana `#0A0D0C` con resplandor sutil verde-esmeralda y textura limpia.
    - Isotipo circular minimalista + nombre de instancia (`Radio Móvil Central`).
    - Titular *"El pulso de tu operación, en un solo lugar."* y subtítulo de gestión de sucursales, conductores y flota.
    - Tarjeta inferior compacta de estado real conectada a `GET /api/v1/health` (`• Servicio operativo` en verde o `• Sin conexión con API` en rojo).
  - **Panel Derecho (Formulario adaptativo Claro/Oscuro):**
    - Botón flotante superior para alternar **Modo Claro / Modo Oscuro** en tiempo real.
    - Tarjeta limpia (`rounded-2xl`, borde sutil) con título `"Iniciar sesión"` y subtítulo `"Ingresa con tu correo electrónico o celular registrado."`.
    - Input `Correo o celular` (`identifier`) con ícono y validación Zod.
    - Input `Contraseña` (`password`) con botón ver/ocultar.
    - Alerta inline para errores del servidor (`401` credenciales inválidas / cuenta suspendida, `400` validación, o rechazo de rol móvil).
    - Botón CTA **Amarillo Taxi (`#F5C518`)** `"Ingresar al panel"` con estado cargando.
    - Pie discreto: `"Panel Administrativo · Bolivia (BOT)"`.

**Entregable:** Login funcional, responsivo y visualmente alineado en Modo Claro y Modo Oscuro.

---

## Paso 1.6 — Shell Base Autenticado y Pantalla "Mi Perfil" (`/profile`)

Al iniciar sesión, el usuario aterriza en el esqueleto real del panel (inspirado directamente en el rail lateral y topbar de `image1OScuro.png` y `image2Claro.png`) y puede administrar su propia cuenta.

- [x] **Shell Base (`AdminLayout.tsx`):**
  - **Sidebar flotante oscuro (`#111311` / `#0A0C0B`, bordes redondeados):**
    - Arriba: isotipo circular.
    - Centro: navegación base (por ahora activos **Resumen** y **Mi Perfil**, más accesos marcados como *"Próxima fase"* o limpios para ir habilitando en Fases 2–5).
    - Abajo: avatar del usuario autenticado (clic lleva a `/profile`) + botón **Cerrar sesión** (`LogOut`).
    - En Modo Claro el ítem activo usa cuadrado **Amarillo Taxi `#F5C518`** (`image2Claro.png`); en Modo Oscuro usa pill blanco de alto contraste o Amarillo Taxi (`image1OScuro.png`).
  - **Topbar:**
    - Izquierda: indicador de **Espacio de trabajo** (muestra `Todas las sucursales` para `ADMIN` o el nombre de su sucursal ej. `Sucursal La Paz (LP)` para `BRANCH_ADMIN`).
    - Derecha: indicador de estado API (`/health`), botón **Modo Claro / Oscuro**, y bloque de usuario (`fullName` + etiqueta de rol `Administrador Global` / `Admin de Sucursal`).
- [x] **Vista de Inicio temporal (`/`):** tarjeta limpia de bienvenida con los datos reales de la sesión (`user`, `branch`, `lastLoginAt`) y estado de los módulos próximos a construir.
- [x] **Vista Mi Perfil (`/profile`):**
  - **Tarjeta de Avatar:** muestra `user.avatarUrl` (o iniciales), permite subir nueva foto (`POST /api/v1/uploads/profile-avatar`), validando `JPEG/PNG/WEBP` <= `5 MB` y actualizando el Topbar/Sidebar al instante.
  - **Tarjeta de Datos Personales:** formulario editable para `firstName`, `lastName` y `phone` conectado a `PATCH /api/v1/users/me` (con feedback toast y manejo de error `409 CONFLICT` si el celular ya existe).
  - **Tarjeta de Cuenta (solo lectura):** email, rol, sucursal asignada, estado `ACTIVE` y último ingreso.

**Entregable:** Flujo completo de sesión autenticada + edición de perfil y avatar contra el backend real.

---

## Paso 1.7 — Checklist de Verificación (QA de Fase 1)

Para dar por cerrada la **Fase 1 (Auth)** y avanzar a la **Fase 2 (Sucursales)**, deben pasar todas estas pruebas contra el backend corriendo en `localhost:3000`:

- [x] **Login `ADMIN` por email:** `admin@taxiapp.bo` entra correctamente y muestra rol *Administrador Global*. *(Verificado vía API live)*
- [x] **Login `ADMIN` por celular:** `70000000` (8 dígitos) y `+59170000000` inician sesión correctamente. *(Verificado vía API live)*
- [x] **Login `BRANCH_ADMIN`:** `admin.lp@taxiapp.bo` entra y muestra su sucursal fija (`Sucursal La Paz`). *(Verificado vía API live)*
- [x] **Bloqueo de roles móviles:** `juan.conductor@taxiapp.bo` devuelve `role=DRIVER` (bloqueado en `AuthContext` con `403 FORBIDDEN_ROLE`); nota: `pasajero@gmail.com` no existe o tiene otra contraseña en la BD actual.
- [x] **Credenciales erróneas:** contraseña incorrecta devuelve `401` y muestra alerta inline sin recargar la página. *(Verificado vía API live)*
- [x] **Persistencia:** recargar (`F5`) mantiene la sesión vía `GET /api/v1/auth/me`. *(Verificado vía API live)*
- [x] **Renovación automática:** `POST /api/v1/auth/refresh-token` emite nuevo `accessToken` válido y `api-client.ts` reintenta automáticamente ante `401`. *(Verificado vía API live)*
- [x] **Mi Perfil:** formulario `PATCH /users/me` y subida de avatar `POST /uploads/profile-avatar` integrados con validación de 5 MB y actualización en vivo del shell.
- [x] **Tema Dual + Logo AppTaxi + Sidebar desplegable:** Modo Claro / Modo Oscuro Apple Frosted Glass, ícono adaptable de AppTaxi y sidebar con hover + botón fijo `Fijar menú / Plegar menú`.
- [x] **Build limpio:** `npm run build:frontend` termina con 0 errores de TypeScript y Vite.

---

# Fase 2 — Sucursales, Selector Global y Administradores de Sucursal

**Contratos backend que cubre esta fase:**
- `GET /api/v1/branches`
- `POST /api/v1/branches` *(solo `ADMIN`)*
- `GET /api/v1/catalogs/bolivia-departments`
- `POST /api/v1/users/branch-admins` *(solo `ADMIN`)*
- `PATCH /api/v1/users/:id/status`

## Pasos de Fase 2
- [x] **Paso 2.1:** Crear primitivas Apple Glass `Select` y `Modal`, contratos `branch.types.ts`, validadores Zod y capa `branches.api.ts`.
- [x] **Paso 2.2:** Crear `BranchContext.tsx` y conectar el selector interactivo de sucursal en el Topbar (`ADMIN` elige sucursal o `Todas`; `BRANCH_ADMIN` ve su sucursal fija).
- [x] **Paso 2.3:** Construir pantalla `/branches` con KPIs reales, listado de sucursales, modal **Nueva Sucursal** (`POST /branches` con departamentos ya registrados deshabilitados) y modal **Nuevo Admin de Sucursal** (`POST /users/branch-admins`).
- [x] **Paso 2.4:** Crear modal reutilizable `UserStatusDialog` (`PATCH /users/:id/status`) con confirmación explícita de bloqueo en Supabase Auth y protección contra auto-modificación.
- [x] **Paso 2.5:** Habilitar `/branches` en el Sidebar y Router, actualizar `HomePage`, compilar limpio y ejecutar QA contra el backend.

---

# Fase 3 — Gestión de Conductores, Documentos CI y Verificación Documental

**Contratos backend que cubre esta fase (`backend/docs/drivers.md`, `uploads.md` y `users.md`):**
- `POST /api/v1/drivers`
- `GET /api/v1/drivers` (`branchId`, `verificationStatus`, `onlyAvailable`, `search`, `limit`)
- `GET /api/v1/drivers/:id` *(devuelve `ciFrontUrl` y `ciBackUrl` firmadas por 300 s)*
- `PATCH /api/v1/drivers/:id`
- `PATCH /api/v1/drivers/:id/verify` (`status`: `PENDING | APPROVED | REJECTED`, `notes`)
- `POST /api/v1/uploads/profile-avatar?targetUserId=:id`
- `POST /api/v1/uploads/driver-ci/:driverId/:side` (`ci-front` | `ci-back`)
- `PATCH /api/v1/users/:id/status` *(reutilizando `UserStatusDialog`)*

---

## Paso 3.1 — Contratos, Validadores y Capa API de Conductores

- [x] Crear `src/types/driver.types.ts`:
  - `DriverAffiliateType`: `'SOCIO_TITULAR' | 'INQUILINO' | 'ASALARIADO'`
  - `VerificationStatus`: `'PENDING' | 'APPROVED' | 'REJECTED'`
  - `DriverCiSide`: `'ci-front' | 'ci-back'`
  - `DriverProfileView`, `DriverView` (`{ user, profile }`), `ListDriversParams`, `CreateDriverPayload`, `UpdateDriverPayload`, `VerifyDriverPayload`, `UploadDriverCiResponse`.
- [x] Agregar esquemas Zod en `src/lib/validators.ts`:
  - `createDriverSchema`: `branchId` (requerido para `ADMIN`), `firstName`, `lastName`, `phone` (boliviano), `email` (opcional), `password` (>= 6), `birthDate` (`YYYY-MM-DD`, validación edad `>= 18` años), `ciNumber`, `ciComplement` (opcional), `ciIssuedDept` (9 departamentos), `address`, `affiliateType`.
  - `updateDriverSchema`: campos editables permitidos por `PATCH /drivers/:id` (**sin** `email`, `password` ni `branchId` para cumplir `forbidNonWhitelisted`).
  - `verifyDriverSchema`: `status` (`PENDING | APPROVED | REJECTED`) y `notes` opcional.
- [x] Crear `src/features/drivers/api/drivers.api.ts` con funciones tipadas (`listDrivers`, `getDriver`, `createDriver`, `updateDriver`, `verifyDriver`, `uploadDriverAvatar`, `uploadDriverCi`).

**Entregable:** Capa de datos y validaciones de conductores 100% alineada al backend.

---

## Paso 3.2 — Primitivas UI Reutilizables (`ImageDropzone` y `useDebounce`)

- [x] Crear hook `src/hooks/useDebounce.ts` (`300 ms`) para el buscador de conductores (reutilizable luego en socios, vehículos y móviles).
- [x] Crear `src/components/ui/ImageDropzone.tsx` (estética Apple Frosted Glass):
  - Soporta clic o arrastrar/soltar (`drag & drop`).
  - Valida `JPEG/PNG/WEBP` y peso `<= 5 MB` antes de enviar al servidor.
  - Muestra vista previa actual, estado cargando con spinner, botón de reemplazo, botón de **ampliar imagen (lightbox modal)** y botón **Refrescar documento** si la Signed URL de 300 s expiró o falló (`onError`).

**Entregable:** Componentes listos para documentos privados (CI) y futuras fotos de vehículos.

---

## Paso 3.3 — Directorio de Conductores (`/drivers`)

- [x] Construir `src/features/drivers/pages/DriversListPage.tsx`:
  - **Encabezado:** título `"Conductores"`, subtítulo indicando el alcance activo (`Todas las sucursales` o sucursal seleccionada en Topbar) y botón primario **`+ Nuevo conductor`**.
  - **KPIs reales en tarjetas glass:** Total de conductores listados, Aprobados (`APPROVED`), Pendientes de verificación (`PENDING`) y Disponibles sin móvil.
  - **Barra de filtros Apple Glass:**
    - Tabs píldora para `verificationStatus` (`Todos`, `Pendientes`, `Aprobados`, `Rechazados`).
    - Buscador con debounce `300 ms` (`search`: nombre, CI o celular).
    - Toggle *"Solo disponibles (sin móvil)"* (`onlyAvailable=true`).
    - Hereda automáticamente `selectedBranchId` del `BranchContext` cuando el usuario es `ADMIN`.
  - **Tabla / Vista responsive:** Avatar + nombre completo + celular/email, CI formateado (`tabular-nums`), tipo de afiliado, badge de verificación (`APPROVED`/`PENDING`/`REJECTED`), estado de cuenta (`ACTIVE`/`SUSPENDED`...) y acciones rápidas (`Ver / Verificar`, `Editar`, `Cambiar estado` con `UserStatusDialog`).

**Entregable:** Listado filtrable y sincronizado con el selector global de sucursales.

---

## Paso 3.4 — Registro y Edición de Conductor (`/drivers/new` y `/drivers/:id/edit`)

- [x] Construir `src/features/drivers/pages/DriverFormPage.tsx` (soporta modo **Alta** y modo **Edición**):
  - **Sección 1 — Cuenta y Sucursal:** `branchId` (solo visible/editable para `ADMIN` en alta, preseleccionado con `selectedBranchId`), `firstName`, `lastName`, `phone`, más `email` (opcional) y `password` solo en alta.
  - **Sección 2 — Identidad y Afiliación:** `birthDate` (con indicador de edad >= 18), `ciNumber`, `ciComplement` (opcional), `ciIssuedDept` (desde `GET /catalogs/bolivia-departments`), `address` y selector visual de `affiliateType` (`SOCIO_TITULAR`, `INQUILINO`, `ASALARIADO`).
  - Manejo explícito de errores `409 CONFLICT` (celular, correo o CI ya registrados) y `400 VALIDATION_ERROR`.
  - Al registrar (`201 Created`): toast de éxito y redirección directa a `/drivers/:id` para subir inmediatamente el avatar y las fotos de CI.

**Entregable:** Alta y edición completas de conductores sin errores de validación.

---

## Paso 3.5 — Ficha del Conductor, Documentos CI y Verificación (`/drivers/:id`)

- [x] Construir `src/features/drivers/pages/DriverDetailPage.tsx`:
  - Consulta `GET /api/v1/drivers/:id` con `staleTime: 180_000` (3 minutos, menor a los 300 s de expiración de Signed URLs).
  - **Encabezado del conductor:** Avatar editable (`POST /uploads/profile-avatar?targetUserId=:id`), nombre, CI formateado, celular, dirección, rating (`ratingAvg`), viajes (`totalTrips`), sucursal y botones **`Editar datos`** y **`Cambiar estado`** (`UserStatusDialog`).
  - **Tarjetas de CI Privado (Anverso y Reverso):** dos `ImageDropzone` lado a lado conectados a `POST /uploads/driver-ci/:driverId/ci-front` y `ci-back`, con previsualización instantánea desde `signedUrl`, visor ampliado para leer el documento con claridad y botón de refrescar enlace firmado.
  - **Panel de Verificación Documental (`PATCH /drivers/:id/verify`):**
    - Muestra `verificationStatus` actual y `verificationNotes`.
    - Permite elegir `APPROVED` (Aprobar), `REJECTED` (Rechazar) o `PENDING` (Pendiente), escribir notas de revisión y guardar invalidando la caché de `['drivers']` y `['driver', id]`.

**Entregable:** Ciclo completo de verificación documental y gestión de imágenes privadas.

---

## Paso 3.6 — Integración de Navegación, Build y QA de Fase 3

- [x] Mover **Conductores (`/drivers`)** de `UPCOMING_NAV` a `ACTIVE_NAV` en `AdminLayout.tsx`.
- [x] Registrar rutas `/drivers`, `/drivers/new`, `/drivers/:id` y `/drivers/:id/edit` en `App.tsx` y habilitar la tarjeta de Fase 3 en `HomePage.tsx`.
- [x] Verificar `npm run build:frontend` con `0` errores.
- [ ] Ejecutar pruebas de QA contra `localhost:3000`:
  - [x] Listar conductores como `ADMIN` (global y filtrando por sucursal) y como `BRANCH_ADMIN` (solo su sucursal). *(Verificado vía API live)*
  - [x] Filtrar por `verificationStatus`, `onlyAvailable` y búsqueda por CI/nombre/celular. *(Verificado vía API live)*
  - [ ] Registrar un conductor nuevo, editar sus datos y validar rechazo si es menor de 18 años o CI duplicado (`409`).
  - [ ] Subir avatar, CI anverso (`ci-front`) y CI reverso (`ci-back`), abrir zoom y verificar que `signedUrl` carga correctamente.
  - [ ] Aprobar / rechazar verificación documental (`PATCH /drivers/:id/verify`) y cambiar estado de cuenta (`PATCH /users/:id/status`).

---

# Fase 4 — Socios/Inquilinos Propietarios y Flota de Vehículos

> **Nota transversal sobre listados:** El backend aún no expone paginación por páginas (`page`/`offset`/`total`), solo `limit` (`1..100`) para buscadores/autocomplete. En los listados principales (`/drivers`, `/partners`, `/vehicles`) se omitirá `limit` para no recortar registros artificialmente; se reserva `limit` exclusivamente para los autocompletes de Fase 5.

**Contratos backend que cubre esta fase (`backend/docs/partners.md`, `vehicles.md` y `uploads.md` §3):**
- **Socios e Inquilinos:**
  - `POST /api/v1/partners`
  - `GET /api/v1/partners` (`branchId`, `affiliateType`, `isActive`, `search`, `limit`)
  - `GET /api/v1/partners/:id`
  - `PATCH /api/v1/partners/:id`
- **Catálogo Global Marca → Modelo:**
  - `GET /api/v1/vehicle-brands` | `POST /api/v1/vehicle-brands`
  - `GET /api/v1/vehicle-models?brandId=<uuid>` | `POST /api/v1/vehicle-models`
- **Vehículos y Fotos Etiquetadas:**
  - `POST /api/v1/vehicles`
  - `GET /api/v1/vehicles` (`branchId`, `onlyAvailable`, `status`, `brandId`, `modelId`, `search`, `limit`)
  - `GET /api/v1/vehicles/:id`
  - `PATCH /api/v1/vehicles/:id`
  - `POST /api/v1/uploads/vehicle-photo/:vehicleId/:tag` (`FRONT`, `BACK`, `SIDE_LEFT`, `SIDE_RIGHT`, `INTERIOR`, `PLATE`)

---

## Paso 4.1 — Contratos, Validadores Zod y Capas API (`partners` y `vehicles`)

- [x] Crear `src/types/partner.types.ts`:
  - `PartnerAffiliateType`: `'SOCIO' | 'INQUILINO'` *(distinto de `DriverAffiliateType`, que usa `SOCIO_TITULAR`)*
  - `PartnerView` (`id`, `branchId`, `firstName`, `lastName`, `fullName`, `phone`, `entryDate`, `affiliateType`, `isActive`, `createdAt`, `updatedAt`)
  - `ListPartnersParams`, `CreatePartnerPayload`, `UpdatePartnerPayload`.
- [x] Crear `src/types/vehicle.types.ts`:
  - `VehicleStatus`: `'ACTIVE' | 'INACTIVE' | 'MAINTENANCE'`
  - `VehiclePhotoTag`: `'FRONT' | 'BACK' | 'SIDE_LEFT' | 'SIDE_RIGHT' | 'INTERIOR' | 'PLATE'`
  - `VehicleBrandView`, `VehicleModelView`, `VehiclePhotoView`, `VehicleView` (`photoUrl`, `photos[]`, `status`, `isAssigned`, etc.)
  - `ListVehiclesParams`, `CreateVehicleBrandPayload`, `CreateVehicleModelPayload`, `CreateVehiclePayload`, `UpdateVehiclePayload`, `UploadVehiclePhotoResponse`.
- [x] Agregar esquemas Zod en `src/lib/validators.ts`:
  - `createPartnerSchema` (`branchId` opcional en esquema / requerido en UI para `ADMIN`, `firstName`, `lastName`, `phone` boliviano, `entryDate` `YYYY-MM-DD`, `affiliateType`: `'SOCIO' | 'INQUILINO'`).
  - `updatePartnerSchema` (`firstName`, `lastName`, `phone`, `entryDate`, `affiliateType`, `isActive` boolean — **sin** `branchId`).
  - `createVehicleBrandSchema` (`name` min 2, max 60).
  - `createVehicleModelSchema` (`brandId` requerido, `name` min 1, max 80).
  - `createVehicleSchema` (`branchId` para `ADMIN`, `brandId`, `modelId`, `plate` min 4 / alfanumérica con guion/espacio, `year` entero `1950 .. año actual + 1`, `color` min 2).
  - `updateVehicleSchema` (`brandId`, `modelId`, `plate`, `year`, `color`, `status`: `'ACTIVE' | 'INACTIVE' | 'MAINTENANCE'` — **sin** `branchId`).
- [x] Agregar formateadores en `src/lib/formatters.ts`:
  - `formatPartnerAffiliateType('SOCIO' | 'INQUILINO')`
  - `formatVehicleStatus('ACTIVE' | 'INACTIVE' | 'MAINTENANCE')`
  - Metadatos de los 6 tags de fotos (`FRONT`, `PLATE`, `BACK`, `SIDE_LEFT`, `SIDE_RIGHT`, `INTERIOR`).
- [x] Crear `src/features/partners/api/partners.api.ts` y `src/features/vehicles/api/vehicles.api.ts` (incluyendo `uploadVehiclePhoto(vehicleId, tag, file)` con `FormData`).
- [x] Limpieza rápida en `DriversListPage.tsx`: quitar el `limit: 100` forzado en el listado principal de conductores para mostrar todos los registros sin recorte.

**Entregable:** Capas de red, tipos y validaciones de Socios y Vehículos 100% alineados al backend.

---

## Paso 4.2 — Módulo Socios e Inquilinos (`/partners` + Modal Reutilizable)

- [x] Construir `src/features/partners/components/PartnerFormModal.tsx` (modal Apple Glass reutilizable tanto en `/partners` como en Fase 5 dentro de *Nuevo Móvil*):
  - Soporta modo **Alta (`POST /partners`)** y modo **Edición (`PATCH /partners/:id`)**.
  - En alta para `ADMIN`: select de `branchId` preseleccionado con `selectedBranchId` del Topbar (para `BRANCH_ADMIN` se muestra solo lectura y no se envía `branchId`).
  - Campos: `firstName`, `lastName`, `phone` (`tabular-nums`), `entryDate` (`type="date"` → `YYYY-MM-DD`) y selector visual **`Socio` / `Inquilino`**.
  - En edición: agrega switch/toggle de **`isActive`** (*Activo / Inactivo*).
  - Manejo explícito de `409 CONFLICT` (celular duplicado en la sucursal) y callback `onSaved(partner)` para preseleccionar al vuelo en Fase 5.
- [x] Construir `src/features/partners/pages/PartnersListPage.tsx` (`/partners`):
  - **Encabezado:** título `"Socios e inquilinos"`, alcance activo (`BranchContext`) y CTA primario **`+ Nuevo socio`**.
  - **KPIs reales:** Total listados, Socios (`SOCIO`), Inquilinos (`INQUILINO`) y Activos.
  - **Barra de filtros Apple Glass:**
    - Tabs de `affiliateType` (`Todos`, `Socios`, `Inquilinos`).
    - Tabs/select de `isActive` (`Todos`, `Activos`, `Inactivos`).
    - Buscador con `useDebounce(300 ms)` (`search`: nombre, apellido o celular).
  - **Tabla responsive:** Nombre completo, Celular (`tabular-nums`), Fecha de ingreso (`dd/mm/aaaa`), Tipo de afiliado (`Badge`), Estado (`Activo`/`Inactivo`) y botón **`Editar`** (abre `PartnerFormModal` precargado) + toggle rápido de activación/desactivación si se requiere.

**Entregable:** CRUD administrativo completo de socios propietarios e inquilinos.

---

## Paso 4.3 — Gestor y Alta Rápida del Catálogo Marca → Modelo

- [x] Construir `src/features/vehicles/components/VehicleCatalogModal.tsx`:
  - Accesible desde `/vehicles` (*"Catálogo Marcas/Modelos"*) y reutilizable desde el formulario de vehículo para crear una marca o un modelo **al vuelo sin perder los datos escritos**.
  - **Panel de Marcas:** lista `GET /api/v1/vehicle-brands` + formulario rápido `POST /api/v1/vehicle-brands` (manejo de `409 CONFLICT` case-insensitive).
  - **Panel de Modelos (cascada):** al seleccionar una marca carga `GET /api/v1/vehicle-models?brandId=...` + formulario rápido `POST /api/v1/vehicle-models` para añadir modelos a esa marca (manejo de `409 CONFLICT` y `404 NOT_FOUND`).
  - Callbacks `onBrandCreated(brand)` y `onModelCreated(model)` para auto-seleccionar inmediatamente en el formulario de vehículo.

**Entregable:** Gestión completa del catálogo global Marca → Modelo sin fricción.

---

## Paso 4.4 — Inventario de Vehículos (`/vehicles`)

- [x] Construir `src/features/vehicles/pages/VehiclesListPage.tsx`:
  - **Encabezado:** título `"Vehículos"`, alcance activo (`BranchContext`), botón secundario **`Marcas y modelos`** (abre `VehicleCatalogModal`) y CTA primario **`+ Nuevo vehículo`**.
  - **KPIs reales:** Total vehículos, Disponibles para asignar (`status === 'ACTIVE' && !isAssigned`), Asignados a móvil (`isAssigned`) y En mantenimiento (`MAINTENANCE`).
  - **Barra de filtros Apple Glass:**
    - Tabs de `status` (`Todos`, `Activos`, `Mantenimiento`, `Inactivos`) — se deshabilita/atenúa automáticamente si el toggle `onlyAvailable` está encendido (fiel al backend: `status` es ignorado cuando `onlyAvailable=true`).
    - Select de `brandId` + select dependiente de `modelId` (cascada también en filtros).
    - Buscador con `useDebounce(300 ms)` (`search`: placa, marca, modelo o color).
    - Toggle píldora **`Solo disponibles (sin móvil)`** (`onlyAvailable=true`).
  - **Tabla / Grid responsive:** Miniatura (`photoUrl` o placeholder con ícono de auto), **Placa** destacada (`tabular-nums` en negrita), Marca y Modelo, Año (`tabular-nums`), Color, Estado (`ACTIVE` verde, `MAINTENANCE` ámbar, `INACTIVE` neutro), Asignación (`Disponible` verde / `Asignado` neutro), contador de fotos (`photos.length / 6`) y acciones (`Ver / Fotos`, `Editar`).

**Entregable:** Directorio completo de flota física con filtros en cascada y estado de asignación.

---

## Paso 4.5 — Registro y Edición de Vehículo (`/vehicles/new` y `/vehicles/:id/edit`)

- [x] Construir `src/features/vehicles/pages/VehicleFormPage.tsx` (modos **Alta** y **Edición**):
  - **Sucursal:** en alta, select `branchId` obligatorio para `ADMIN` (preseleccionado con `selectedBranchId`) y campo solo lectura para `BRANCH_ADMIN` (omitido del payload). En edición no se envía `branchId`.
  - **Cascada Marca → Modelo:**
    - Select de `brandId` con botón inline **`+`** para crear marca al vuelo.
    - Select de `modelId` dependiente de `brandId` (deshabilitado si no hay marca elegida; al cambiar de marca limpia `modelId` automáticamente) con botón inline **`+`** para crear modelo al vuelo en esa marca.
  - **Datos físicos:** `plate` (uppercase visual, hint ej. `2458-XYZ`, manejo de `409 CONFLICT` por placa duplicada normalizada), `year` (`1950 .. año actual + 1`, `tabular-nums`), `color`.
  - **Estado operativo (solo en edición `PATCH`):** selector visual `ACTIVE` (Activo), `MAINTENANCE` (En mantenimiento), `INACTIVE` (Inactivo).
  - **Flujo tras registrar (`201 Created`):** invalidar `['vehicles']`, mostrar toast y redirigir directo a `/vehicles/:id` para cargar las 6 fotos etiquetadas del vehículo.

**Entregable:** Alta y edición de vehículos con cascada Marca → Modelo y alta rápida de catálogo.

---

## Paso 4.6 — Detalle de Vehículo y Galería de 6 Fotos Etiquetadas (`/vehicles/:id`)

- [x] Construir `src/features/vehicles/pages/VehicleDetailPage.tsx`:
  - Consulta `GET /api/v1/vehicles/:id`.
  - **Encabezado:** Botón volver a `/vehicles`, placa destacada, marca/modelo/año, badges de estado (`ACTIVE`/`MAINTENANCE`/`INACTIVE`) y asignación (`Disponible` / `Asignado a móvil`), y botón **`Editar datos`** (`/vehicles/:id/edit`).
  - **Resumen técnico + Portada:** muestra portada actual (`vehicle.photoUrl`), color, sucursal, fechas de creación/actualización y progreso de galería (`X / 6 fotos cargadas`).
  - **Galería de 6 Slots Estandarizados (`POST /uploads/vehicle-photo/:vehicleId/:tag`):**
    - Reutiliza `ImageDropzone` (drag & drop, validación `JPEG/PNG/WEBP <= 5 MB`, visor lightbox de zoom y reemplazo en 1 clic) en un grid responsive de 2–3 columnas:
      1. **`FRONT` — Foto Frontal** *(badge destacado: `Portada principal` — actualiza `vehicles.photo_url`)*
      2. **`PLATE` — Foto de Placa** *(badge destacado: `Enfocada para OCR` — preparada para verificación automática futura)*
      3. **`BACK` — Foto Trasera**
      4. **`SIDE_LEFT` — Costado Izquierdo**
      5. **`SIDE_RIGHT` — Costado Derecho**
      6. **`INTERIOR` — Interior / Asientos**
    - Muestra marca de tiempo `updatedAt` de cada foto cargada y actualiza inmediatamente la caché de `['vehicle', id]` y `['vehicles']` (reflejando el cambio de portada en el listado al instante).

**Entregable:** Ficha completa de vehículo con gestión fotográfica por ángulo estandarizado.

---

## Paso 4.7 — Integración en Sidebar/Router/Home, Build y QA de Fase 4

- [x] Habilitar en `AdminLayout.tsx`:
  - **Socios (`/partners`)** y **Vehículos (`/vehicles`)** en `ACTIVE_NAV` (dejando solo `Móviles (F5)` en `UPCOMING_NAV`).
- [x] Registrar rutas en `App.tsx`:
  - `/partners`
  - `/vehicles`, `/vehicles/new`, `/vehicles/:id`, `/vehicles/:id/edit`
- [x] Actualizar `HomePage.tsx` (tarjeta Fase 4 activa + accesos rápidos a Socios y Vehículos).
- [x] Verificar `npm run build:frontend` con `0` errores de TypeScript y Vite.
- [ ] Ejecutar pruebas de QA contra `localhost:3000`:
  - [x] Lectura live de socios (`GET /partners`), catálogo Marca → Modelo (`GET /vehicle-brands`, `GET /vehicle-models?brandId=...`) y vehículos (`GET /vehicles`, `GET /vehicles/:id`, `onlyAvailable=true`). *(Verificado vía API live)*
  - [ ] Pruebas de escritura desde UI: crear/editar socio (`409` celular), crear marca/modelo (`409`), crear/editar vehículo (`409` placa, `MAINTENANCE`) y subir fotos `FRONT` y `PLATE`.

---

# Fase 5 — Móviles (Emparejamiento Operativo Conductor + Vehículo + Propietario)

**Contratos backend que cubre esta fase (`backend/docs/mobile-units.md`):**
- **Catálogos globales de Móvil:**
  - `GET /api/v1/mobile-groups` | `POST /api/v1/mobile-groups` (`code` <= 20 único, `name` opcional default `"Grupo <code>"`)
  - `GET /api/v1/mobile-types` | `POST /api/v1/mobile-types` (`name` único, `description` opcional)
- **Disponibilidad de Números de Móvil:**
  - `GET /api/v1/mobile-units/available-numbers` (`branchId` obligatorio para `ADMIN`, `from` >= 1 default `1`, `to` >= `from` default `100`, rango máximo `500`)
- **CRUD de Móviles:**
  - `POST /api/v1/mobile-units` (`branchId`, `mobileNumber`, `driverId`, `vehicleId`, `groupId`, `mobileTypeId` único, `driverIsOwner`, `ownerPartnerId`, `entryDate`, `affiliateType`: `'SOCIO' | 'INQUILINO'`)
  - `GET /api/v1/mobile-units` (`branchId`, `groupId`, `mobileTypeId`, `isActive`, `search` por número/placa/nombre/CI, omitir `limit` en listado principal)
  - `GET /api/v1/mobile-units/:id`
  - `PATCH /api/v1/mobile-units/:id` *(cambiar `vehicleId` o poner `isActive: false` libera automáticamente `isAssigned = false` en el vehículo anterior)*

---

## Paso 5.1 — Contratos, Validadores Zod y Capa API de Móviles

- [x] Crear `src/types/mobile-unit.types.ts`:
  - `MobileGroupView` (`id`, `code`, `name`, `isActive`)
  - `MobileTypeView` (`id`, `name`, `description`, `isActive`)
  - `AvailableMobileNumbersView` (`branchId`, `from`, `to`, `occupiedNumbers: string[]`, `availableNumbers: string[]`)
  - `MobileUnitDriverSummary`, `MobileUnitVehicleSummary`, `MobileUnitGroupSummary`, `MobileUnitTypeSummary`, `MobileUnitOwnerSummary`
  - `MobileUnitView`, `ListMobileUnitsParams`, `AvailableNumbersParams`, `CreateMobileGroupPayload`, `CreateMobileTypePayload`, `CreateMobileUnitPayload`, `UpdateMobileUnitPayload`.
- [x] Agregar esquemas Zod en `src/lib/validators.ts`:
  - `createMobileGroupSchema` (`code` requerido 1..20, `name` opcional <= 60).
  - `createMobileTypeSchema` (`name` requerido 2..60, `description` opcional <= 200).
  - `createMobileUnitSchema` con validación condicional (`.superRefine`):
    - `branchId` (requerido en UI para `ADMIN`), `mobileNumber` (requerido), `driverId`, `vehicleId`, `groupId`, `mobileTypeId` (UUID único), `driverIsOwner` (boolean), `ownerPartnerId` (**obligatorio si `driverIsOwner === false`**, forzado a `null` si `driverIsOwner === true`), `entryDate` (`YYYY-MM-DD`), `affiliateType` (`'SOCIO' | 'INQUILINO'`).
  - `updateMobileUnitSchema`: mismos campos editables + `isActive` boolean (**sin** `branchId` para cumplir `forbidNonWhitelisted`), manteniendo la regla condicional `driverIsOwner` ↔ `ownerPartnerId`.
- [x] Crear `src/features/mobile-units/api/mobile-units.api.ts`:
  - `listGroups`, `createGroup`, `listTypes`, `createType`
  - `getAvailableNumbers(params)`
  - `listMobileUnits(params)`, `getMobileUnit(id)`, `createMobileUnit(payload)`, `updateMobileUnit(id, payload)` *(enviando explícitamente `ownerPartnerId: null` cuando `driverIsOwner === true` en `POST`/`PATCH`)*.

**Entregable:** Contratos, validaciones condicionales y capa API 100% fieles a `backend/docs/mobile-units.md`.

---

## Paso 5.2 — Primitiva Reutilizable `AsyncCombobox` (Apple Glass Autocomplete)

- [x] Crear `src/components/ui/AsyncCombobox.tsx`:
  - Buscador desplegable `glass-panel-elevated` con `useDebounce(300 ms)`, indicador de carga (`Loader2`), estado vacío claro, botón limpiar selección y navegación por teclado (`ESC` para cerrar).
  - Permite renderizar ítems enriquecidos (ej. avatar/miniatura, título principal, subtítulo `tabular-nums` y badge) y un slot opcional de acción rápida en el pie (ej. **"+ Registrar nuevo socio"**).
  - Alimentará con `?limit=20&search=...` los 3 selectores dinámicos de Fase 5:
    1. **Conductores disponibles** (`GET /drivers?branchId=...&onlyAvailable=true&search=...&limit=20`)
    2. **Vehículos disponibles** (`GET /vehicles?branchId=...&onlyAvailable=true&search=...&limit=20`)
    3. **Socios activos** (`GET /partners?branchId=...&isActive=true&search=...&limit=20`)

**Entregable:** Selector asíncrono reutilizable con soporte de búsqueda server-side.

---

## Paso 5.3 — Gestor de Catálogos: Grupos (`A–Z`) y Tipos de Móvil

- [x] Construir `src/features/mobile-units/components/MobileCatalogsModal.tsx`:
  - Accesible desde `/mobile-units` (*"Grupos y tipos"*) y con botón inline `+` desde el formulario de móvil.
  - **Pestaña / Columna Grupos (`GET/POST /mobile-groups`):** muestra chips `Grupo A` .. `Grupo Z` + alta rápida de nuevos grupos (`code` normalizado en mayúsculas, `name` opcional; manejo de `409 CONFLICT`).
  - **Pestaña / Columna Tipos de Móvil (`GET/POST /mobile-types`):** muestra `Automóvil`, `Carga`, `Minivan`, `Vagoneta` con su `description` + alta rápida (`name` único `409`, `description` opcional).
  - Callbacks `onGroupCreated` y `onTypeCreated` para auto-seleccionar sin perder el formulario.

**Entregable:** Administración de grupos y tipos de móvil sin salir del flujo operativo.

---

## Paso 5.4 — Listado Operativo de Móviles (`/mobile-units`)

- [x] Construir `src/features/mobile-units/pages/MobileUnitsListPage.tsx`:
  - **Encabezado:** título `"Móviles"`, alcance activo (`BranchContext`), botón secundario **`Grupos y tipos`** y CTA primario **`+ Nuevo móvil`**.
  - **KPIs reales:** Total móviles listados, Móviles activos (`isActive = true`), Propietario = Conductor (`driverIsOwner = true`) y Propietario = Socio (`driverIsOwner = false`).
  - **Barra de filtros Apple Glass:**
    - Tabs de estado (`Todos`, `Activos`, `Inactivos`).
    - Select de `groupId` (`Grupo A`..`Z`) y select de `mobileTypeId` (`Automóvil`, `Minivan`, etc.).
    - Buscador con `useDebounce(300 ms)` (`search`: número de móvil, placa, nombre o CI del conductor).
    - Hereda `selectedBranchId` del Topbar para `ADMIN`.
  - **Tabla responsive:**
    1. **Nro. Móvil** (badge destacado `tabular-nums`, ej. `#15`)
    2. **Conductor** (`driver.fullName`, `driver.ciFormatted`, `driver.phone`)
    3. **Vehículo** (miniatura `vehicle.photoUrl`, placa en negrita `tabular-nums`, `brandName modelName (year)`)
    4. **Grupo y Tipo** (`group.name` · `mobileType.name`)
    5. **Propietario** (`owner.fullName`, etiqueta `Conductor` o `Socio` + `affiliateType`)
    6. **Estado** (`Activo` / `Inactivo`) y acciones (`Ver ficha`, `Editar`).

**Entregable:** Vista operativa central del sindicato/radiotaxi con filtros en vivo.

---

## Paso 5.5 — Crear y Editar Móvil (`/mobile-units/new` y `/mobile-units/:id/edit`)

- [x] Construir `src/features/mobile-units/pages/MobileUnitFormPage.tsx` (soporta **Alta** y **Edición**):
  1. **Sucursal (`branchId`):**
     - En alta para `ADMIN`: select obligatorio preseleccionado con `selectedBranchId`. Cambiar de sucursal limpia `driverId`, `vehicleId`, `ownerPartnerId` y recarga `available-numbers` (garantiza que conductor, vehículo y socio pertenezcan a la misma sucursal).
     - En alta para `BRANCH_ADMIN`: campo solo lectura (el backend toma su sucursal automáticamente). En edición no se envía `branchId`.
  2. **Selector Inteligente de Nro. de Móvil (`GET /mobile-units/available-numbers`):**
     - Presets rápidos de rango (`1–100`, `101–200`, `201–300`, `301–500` respetando el límite máximo de 500 por consulta) + input de `mobileNumber` editable.
     - Grilla scrollable de chips con los números disponibles (`availableNumbers`), indicador de cuántos números están ocupados (`occupiedNumbers.length`) y selección en 1 clic. En edición muestra también el número actual del móvil como opción válida.
  3. **Grupo (`groupId`) y Tipo de Móvil (`mobileTypeId`):** selects simples con botón `+` para abrir `MobileCatalogsModal`.
  4. **Conductor (`driverId`):** `AsyncCombobox` conectado a `GET /drivers?branchId=...&onlyAvailable=true&search=...&limit=20` (en edición incluye al conductor actualmente asignado como opción válida para no perderlo).
  5. **Vehículo (`vehicleId`) + Tarjeta Solo Lectura (regla visual clave):**
     - `AsyncCombobox` conectado a `GET /vehicles?branchId=...&onlyAvailable=true&search=...&limit=20` (en edición incluye al vehículo actual).
     - Al elegir un vehículo, se autocompleta automáticamente un **panel de solo lectura** (borde punteado `--border-dashed`, estilo `sistema-diseno.md`) mostrando: **Foto portada, Marca, Modelo, Placa, Año y Color**.
  6. **Propietario del Móvil (`driverIsOwner` + `ownerPartnerId`):**
     - Switch **`¿El conductor es el propietario?`**:
       - **`true`:** oculta el buscador de socios, muestra tarjeta resumen solo lectura con los datos del conductor elegido y envía `ownerPartnerId: null`.
       - **`false`:** habilita `AsyncCombobox` de socios (`GET /partners?branchId=...&isActive=true&search=...&limit=20`) + botón **"+ Registrar nuevo socio"** (reutilizando `PartnerFormModal` con auto-selección al guardar).
     - Campos complementarios: `entryDate` (`YYYY-MM-DD`) y selector **`Socio` / `Inquilino`** (`affiliateType`).
  7. **Manejo de errores e invalidación de cachés:**
     - Maneja `409 CONFLICT` (número ocupado, conductor ya asignado, vehículo ya asignado) y `400 VALIDATION_ERROR`.
     - Al guardar (`POST` o `PATCH`), invalida **`['mobile-units']`**, **`['mobile-unit', id]`**, **`['available-numbers']`**, **`['vehicles']`** y **`['drivers']`** para que la disponibilidad se actualice en toda la app al instante.

**Entregable:** Flujo completo de emparejamiento y reasignación con validación estricta y autocompletado visual.

---

## Paso 5.6 — Ficha Consolidada del Móvil y Desactivación (`/mobile-units/:id`)

- [x] Construir `src/features/mobile-units/pages/MobileUnitDetailPage.tsx`:
  - Consulta `GET /api/v1/mobile-units/:id`.
  - **Encabezado:** Botón volver a `/mobile-units`, insignia grande `#mobileNumber`, badges `group.name`, `mobileType.name` y estado `Activo`/`Inactivo`, más acciones **`Imprimir ficha`** (`window.print()`), **`Editar móvil`** (`/mobile-units/:id/edit`) y **`Desactivar / Reactivar móvil`**.
  - **4 bloques consolidados en tarjetas Apple Glass:**
    1. **Resumen Operativo:** Nro. Móvil, Sucursal, Grupo, Tipo de móvil, Fecha de ingreso (`dd/mm/aaaa`), Tipo de afiliado y Fechas de auditoría.
    2. **Conductor Asignado:** Nombre completo, CI formateado (`tabular-nums`), Celular y enlace directo a su ficha `/drivers/:driverId`.
    3. **Vehículo Asignado:** Portada (`photoUrl`), Placa (`tabular-nums`), Marca, Modelo, Año, Color y enlace directo a `/vehicles/:vehicleId`.
    4. **Propietario / Titular:** Badge indicando si es **Mismo conductor** o **Socio propietario**, Nombre completo, Celular, Fecha de ingreso y Afiliación.
  - **Modal de Desactivación / Reactivación (`PATCH /mobile-units/:id` con `{ isActive: false | true }`):**
    - Al desactivar (`isActive: false`), muestra aviso explícito: *"El vehículo asignado quedará automáticamente libre (`isAssigned = false`) y el número de móvil podrá reutilizarse."*
    - Al reactivar (`isActive: true`), maneja `409 CONFLICT` si el número, conductor o vehículo ya fueron ocupados por otro móvil activo.
  - **Estilos `@media print` en `src/index.css`:** oculta Sidebar, Topbar y botones de acción al imprimir la ficha técnica.

**Entregable:** Ficha consolidada imprimible y ciclo completo de activación/desactivación con liberación automática de flota.

---

## Paso 5.7 — Integración en Sidebar/Router/Home, Build y QA de Fase 5

- [x] Mover **Móviles (`/mobile-units`)** a `ACTIVE_NAV` en `AdminLayout.tsx` (eliminando la sección `Próximas fases` del sidebar al quedar todos los módulos operativos habilitados).
- [x] Registrar rutas `/mobile-units`, `/mobile-units/new`, `/mobile-units/:id` y `/mobile-units/:id/edit` en `App.tsx`, y habilitar la tarjeta de Fase 5 en `HomePage.tsx`.
- [x] Verificar `npm run build:frontend` con `0` errores de TypeScript y Vite.
- [ ] Ejecutar pruebas de QA contra `localhost:3000`:
  - [x] Lectura live: `GET /mobile-groups` (`26`), `GET /mobile-types` (`4`), `GET /mobile-units/available-numbers` (`LP`: ocupado `1`, libres `99`), `GET /mobile-units` (`1`) y `GET /mobile-units/:id` (`#1`). *(Verificado vía API live)*
  - [ ] Pruebas de escritura desde UI: crear grupo/tipo (`409`), emparejar conductor + vehículo disponibles, comprobar que desaparecen de `onlyAvailable=true` y `available-numbers`, probar switch `driverIsOwner` (`true`/`false`), reasignar o desactivar móvil verificando que el vehículo queda libre (`isAssigned = false`), y probar impresión de la ficha.

---

# Fase 6 — Dashboard Operativo, Buscador Global y Optimización Final

- [x] **Paso 6.1 — Buscador Global del Topbar (`GlobalSearchBar.tsx`):** búsqueda paralela con debounce (`300 ms`) y atajo `Ctrl+K` sobre móviles, conductores y vehículos respetando la sucursal activa en `BranchContext`.
- [x] **Paso 6.2 — Dashboard Operativo Real (`HomePage.tsx`):** KPIs en vivo (móviles activos, conductores aprobados/pendientes, vehículos disponibles/ocupación, socios/sucursales), barras segmentadas de estado de flota y verificación CI, monitor de salud PostgreSQL/PostGIS, cola de conductores pendientes de revisión CI y tabla de móviles recientes (0 datos ficticios).
- [x] **Paso 6.3 — Code Splitting y Rendimiento:** carga diferida con `React.lazy` + `Suspense` para todas las rutas en `App.tsx` y `manualChunks` en `vite.config.ts` (`react-vendor`, `query-vendor`, `form-vendor`, `icons-vendor`) dejando todos los chunks muy por debajo de 500 kB.
- [x] **Paso 6.4 — Cierre de Documentación y Build Monorepo:** actualización de `sistema-diseno.md`, `README.md`, `arquitectura.md`, creación de `ContextNewChat.md` y compilación completa del monorepo (`npm run build`: `shared` → `backend` → `frontend`).
- [x] **Paso 6.5 — Pulido Visual Premium (post-revisión):**
  - `FleetTelemetryCard.tsx`: tarjeta de telemetría operativa en `/` con anillo SVG radial multi-segmento interactivo y pestañas (`Flota`, `Verificación CI`, `Titularidad`).
  - Calibración Apple Frosted Glass en **Modo Claro** (translucidez `0.46–0.72`, `saturate(205%)`, doble borde especular, `.glass-modal` y `--modal-scrim` ligero).
  - Rediseño de `/login` a monolito central imponente (`540px`, escenario sobrio monocromático con luz cenital y anillos hairline, sin división en dos tarjetas ni colorido excesivo).
