# Especificación Frontend: Conductores y Socios/Inquilinos

Cubre los módulos backend: `drivers.md`, `partners.md` y `uploads.md` (secciones 1 y 2).

---

## 1. Conductores (`/drivers`)

### A. Listado (`/drivers`)
- **Endpoint:** `GET /api/v1/drivers`
- **Filtros (Query Params):**
  - `branchId`: heredado del `BranchContext` cuando el usuario es `ADMIN` (si elige una sucursal específica).
  - `verificationStatus`: tabs rápidos (`Todos`, `PENDING`, `APPROVED`, `REJECTED`).
  - `onlyAvailable`: toggle *"Solo disponibles (sin móvil)"*.
  - `search`: input con debounce (`300 ms`) — busca por nombre, apellido, CI o celular.
  - `limit`: `50` o `100` (según densidad de tabla).
- **Columnas de la tabla:**
  1. Conductor (avatar circular + `fullName` + `email` o `phone`)
  2. Documento CI (`profile.ciFormatted`, `tabular-nums`)
  3. Afiliación (`SOCIO_TITULAR` / `INQUILINO` / `ASALARIADO`)
  4. Verificación (badge: `APPROVED` verde, `PENDING` ámbar, `REJECTED` rojo)
  5. Estado de cuenta (`user.status`)
  6. Acciones (`Ver / Verificar`, `Editar`, `Cambiar estado`)

### B. Crear / Editar Conductor (`/drivers/new`, `/drivers/:id/edit`)
- **Endpoints:** `POST /api/v1/drivers` | `PATCH /api/v1/drivers/:id`
- **Campos:**
  - `branchId` *(solo en alta y obligatorio para `ADMIN`; se preselecciona con la sucursal activa)*
  - `firstName`, `lastName` *(requeridos)*
  - `phone` *(requerido; al editar también sincroniza en Supabase Auth)*
  - `email` *(opcional en alta; **no enviar** en `PATCH` porque el endpoint de edición no lo acepta)*
  - `password` *(solo en alta, mínimo 6 caracteres; **no enviar** en `PATCH`)*
  - `birthDate` *(requerido, formato `YYYY-MM-DD`, validar edad >= 18 años)*
  - `ciNumber` *(requerido)*, `ciComplement` *(opcional)*, `ciIssuedDept` *(requerido, 9 deptos de Bolivia)*
  - `address` *(requerido)*
  - `affiliateType`: `"SOCIO_TITULAR" | "INQUILINO" | "ASALARIADO"` (default `"SOCIO_TITULAR"`).
- **Flujo recomendado tras crear (`201 Created`):**
  - Redirigir directamente a `/drivers/:id` con foco en la pestaña de **Documentos y Fotos** para subir de inmediato el avatar y las fotos de CI (`ci-front` y `ci-back`).

### C. Detalle, Documentos y Verificación (`/drivers/:id`)
- **Endpoints:**
  - `GET /api/v1/drivers/:id`
  - `POST /api/v1/uploads/profile-avatar?targetUserId=:id`
  - `POST /api/v1/uploads/driver-ci/:driverId/ci-front`
  - `POST /api/v1/uploads/driver-ci/:driverId/ci-back`
  - `PATCH /api/v1/drivers/:id/verify`
  - `PATCH /api/v1/users/:id/status`
- **Secciones de la pantalla:**
  1. **Encabezado del conductor:** Avatar editable (`ImageDropzone`), nombre, CI formateado, celular, rating (`ratingAvg`), viajes (`totalTrips`) y selector rápido de estado de cuenta.
  2. **Documentación de Identidad (CI):**
     - Dos tarjetas lado a lado: **Anverso (`ci-front`)** y **Reverso (`ci-back`)**.
     - Soporta subida/reemplazo (`JPEG/PNG/WEBP` <= `5 MB`) y modal de zoom para inspección legible.
     - **Importante (Signed URLs 300 s):** si una imagen expira o falla al cargar, botón *"Refrescar documento"* que invalida/reconsulta `GET /api/v1/drivers/:id`.
  3. **Panel de Verificación Documental:**
     - Muestra `verificationStatus` actual y `verificationNotes`.
     - Botones claros: **Aprobar (`APPROVED`)**, **Rechazar (`REJECTED`)** o **Devolver a Pendiente (`PENDING`)** + textarea de observaciones (`notes`).

---

## 2. Socios e Inquilinos Propietarios (`/partners`)

Administra a los dueños de línea/vehículo cuando el conductor del móvil no es el propietario.

### A. Listado (`/partners`)
- **Endpoint:** `GET /api/v1/partners`
- **Filtros:** `branchId` (para `ADMIN`), `affiliateType` (`SOCIO` | `INQUILINO`), `isActive` (`true`/`false`), `search` (nombre, apellido o celular).
- **Columnas:** Nombre completo, Celular (`+591...`), Fecha de ingreso (formateada `dd/mm/aaaa`), Tipo de afiliado (`SOCIO` / `INQUILINO`), Estado (`Activo` / `Inactivo`) y botón `Editar`.

### B. Crear / Editar Socio (Modal reutilizable)
- **Endpoints:** `POST /api/v1/partners` | `PATCH /api/v1/partners/:id`
- **Reutilización clave:** este mismo modal se abrirá tanto desde `/partners` como desde el botón rápido **"+ Nuevo socio"** dentro del formulario de *Nuevo Móvil* (`/mobile-units/new`).
- **Campos:**
  - `branchId` *(obligatorio para `ADMIN` en alta)*
  - `firstName`, `lastName` *(requeridos)*
  - `phone` *(requerido, único por sucursal -> manejar `409 CONFLICT`)*
  - `entryDate` *(UI amigable `dd/mm/aaaa` o input date -> enviar `YYYY-MM-DD`)*
  - `affiliateType`: **`"SOCIO" | "INQUILINO"`** *(atención: aquí es `SOCIO`, distinto de `SOCIO_TITULAR` en drivers)*
  - `isActive` *(solo en edición `PATCH`)*
