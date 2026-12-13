# Especificación Frontend: Auth, Perfil, Sucursales y Usuarios

Cubre los módulos backend: `auth.md`, `health-catalogs.md`, `branches.md` y `users.md`.

---

## 1. Pantalla de Inicio de Sesión (`/login`)

- **Endpoint:** `POST /api/v1/auth/login`
- **Campos del formulario:**
  - `identifier`: texto requerido (acepta correo electrónico o celular boliviano de 8 dígitos / `+591...`).
  - `password`: contraseña requerida (mínimo 6 caracteres, con botón ver/ocultar).
- **Reglas de UI:**
  - Validar que `user.role` sea `ADMIN` o `BRANCH_ADMIN`. Si es `DRIVER` o `PASSENGER`, no permitir ingreso al panel web y mostrar alerta clara.
  - Guardar `tokens.accessToken`, `tokens.refreshToken`, `user` y `branch`.
  - Redirigir a `/` (o a la ruta originalmente solicitada).
- **Errores a mostrar:**
  - `400 VALIDATION_ERROR`: formato inválido de celular o contraseña < 6 caracteres.
  - `401 UNAUTHORIZED`: credenciales incorrectas o cuenta inactiva/suspendida.

---

## 2. Mi Perfil (`/profile`)

- **Endpoints:**
  - `GET /api/v1/auth/me` (datos iniciales)
  - `PATCH /api/v1/users/me` (`firstName`, `lastName`, `phone`)
  - `POST /api/v1/uploads/profile-avatar` (`multipart/form-data`, campo `file`, sin `targetUserId`)
- **Reglas de UI:**
  - Mostrar rol, sucursal (si aplica), correo electrónico (solo lectura) y última fecha de acceso (`lastLoginAt`).
  - Validar imagen `JPEG/PNG/WEBP` <= `5 MB` antes de subir.
  - Al actualizar perfil o avatar, refrescar inmediatamente el estado en `AuthContext` para reflejar el cambio en el Topbar.

---

## 3. Sucursales (`/branches`)

- **Acceso:** Visible para `ADMIN` (gestión completa) y `BRANCH_ADMIN` (solo visualización de su propia sucursal).
- **Endpoints:**
  - `GET /api/v1/branches`
  - `POST /api/v1/branches` *(solo `ADMIN`)*
  - `GET /api/v1/catalogs/bolivia-departments`
- **Vista Principal:**
  - Tabla / Cards con: Código (`LP`, `SC`, `CB`...), Nombre de Sucursal, Estrategia Tarifaria (`ZONE` = Por Zonas, `TAXIMETER` = Taxímetro), Estado (`Activa` / `Inactiva`) y Fecha de creación.
  - Botón primario **`+ Nueva sucursal`** *(solo `ADMIN`)*.
  - Botón secundario **`+ Nuevo admin de sucursal`** *(solo `ADMIN`)*.
- **Modal Nueva Sucursal:**
  - `departmentCode`: select poblado desde `/catalogs/bolivia-departments` (deshabilitar visualmente los códigos que ya existen en la lista actual).
  - `name`: texto requerido (ej. `"Sucursal Santa Cruz"`).
  - `tariffStrategy`: `"TAXIMETER"` (default) o `"ZONE"`.
  - Manejar `409 CONFLICT` si ya existe sucursal para ese departamento.

---

## 4. Crear Administrador de Sucursal (Modal — solo `ADMIN`)

- **Endpoint:** `POST /api/v1/users/branch-admins`
- **Campos:**
  - `branchId`: select obligatorio con las sucursales activas.
  - `firstName`, `lastName`: requeridos.
  - `email`: requerido, formato email.
  - `phone`: requerido, 8 dígitos o `+591...`.
  - `password`: requerido, mínimo 6 caracteres.
- **Nota de coordinación con backend:** Actualmente no existe `GET /api/v1/users/branch-admins`; al crear un admin exitosamente, mostrar tarjeta/toast de confirmación con sus datos de acceso y preparar la pestaña de listado para conectarse cuando backend agregue el `GET`.

---

## 5. Cambio de Estado de Cuentas (Acción transversal)

- **Endpoint:** `PATCH /api/v1/users/:id/status`
- **Estados:** `ACTIVE` | `INACTIVE` | `SUSPENDED` | `PENDING_VERIFICATION`.
- **Reglas de UI:**
  - Pedir confirmación explícita antes de suspender o desactivar (explicando que bloqueará el inicio de sesión en Supabase Auth).
  - Nunca mostrar esta acción sobre el usuario actualmente autenticado (`user.id === targetId`).
  - `BRANCH_ADMIN` solo ve esta acción en cuentas de rol `DRIVER` de su sucursal.

---

## 6. Monitor de Salud (`/health` en Sidebar)

- **Endpoint:** `GET /api/v1/health` (público).
- **UI:** Tarjeta compacta en el pie del Sidebar con indicador verde (`status === 'ok' && database.connected`) o rojo/ámbar (`degraded`), con modal/popover opcional mostrando `schema`, `postgresVersion`, `postgisVersion` y `timestamp`.
