# Módulo: Users

Base URL: `/api/v1/users`

Gestiona la creación y listado de administradores regionales (`BRANCH_ADMIN`), la edición de datos básicos propios y el cambio de estado de cuentas.

---

## 1. Crear administrador de sucursal (`BRANCH_ADMIN`)

- **Método y ruta:** `POST /api/v1/users/branch-admins`
- **Quién puede usarlo:** Solo `ADMIN` (administrador global).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: application/json`

### Body
```json
{
  "branchId": "uuid",
  "firstName": "Carlos",
  "lastName": "Quispe Flores",
  "email": "admin.lp@taxiapp.bo",
  "phoneCountryCode": "+591",
  "phone": "71500001"
}
```
- `branchId` (`uuid`, requerido): sucursal asignada.
- `firstName` (`string`, requerido).
- `lastName` (`string`, requerido).
- `email` (`string`, requerido, único): el servidor genera automáticamente una contraseña temporal, marca `mustChangePassword = true` y envía las credenciales a este correo vía Brevo.
- `phoneCountryCode` (`string`, opcional, default `"+591"`).
- `phone` (`string`, requerido, único): para Bolivia (`+591`), 8 dígitos iniciando en `5`, `6` o `7`.

### Respuesta (`201 Created`)
```json
{
  "id": "uuid",
  "role": "BRANCH_ADMIN",
  "branchId": "uuid",
  "firstName": "Carlos",
  "lastName": "Quispe Flores",
  "fullName": "Carlos Quispe Flores",
  "email": "admin.lp@taxiapp.bo",
  "phone": "+59171500001",
  "phoneCountryCode": "+591",
  "phoneNumber": "71500001",
  "avatarUrl": null,
  "status": "ACTIVE",
  "mustChangePassword": true,
  "lastLoginAt": null,
  "createdAt": "2026-11-30T16:00:00.000Z"
}
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Campos inválidos, `branchId` no es UUID o formato de celular incorrecto. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | El usuario no tiene rol `ADMIN`. |
| `404` | `NOT_FOUND` | La sucursal (`branchId`) no existe. |
| `409` | `CONFLICT` | Correo o celular ya registrado. |
| `500` | `INTERNAL_SERVER_ERROR` | Error al enviar correo con Brevo (se revierte la creación automáticamente) o error interno. |

---

## 2. Listar administradores de sucursal (`BRANCH_ADMIN`)

- **Método y ruta:** `GET /api/v1/users/branch-admins`
- **Quién puede usarlo:** Solo `ADMIN` (administrador global).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
- **Query Params (opcionales):**
  - `branchId` (`uuid`): filtra los administradores de una sucursal específica. Si se omite, lista los de todas las sucursales.
  - `status` (`"ACTIVE" | "INACTIVE" | "SUSPENDED" | "PENDING_VERIFICATION"`): filtra por estado.
  - `search` (`string`): busca por nombre, apellido, nombre completo, correo electrónico o celular. Al cambiar `search`, omitir `cursor`.
  - `limit` (`integer`, `1..100`, default `25`): registros por página.
  - `cursor` (`string`): token opaco Base64URL devuelto en `pagination.nextCursor`.

### Body
No requiere.

### Respuesta (`200 OK`)
```json
{
  "data": [
    {
      "id": "uuid",
      "branchId": "uuid",
      "branchName": "Sucursal La Paz",
      "branchDepartmentCode": "LP",
      "firstName": "Carlos",
      "lastName": "Quispe Flores",
      "email": "admin.lp@taxiapp.bo",
      "phone": "+59171500001",
      "phoneCountryCode": "+591",
      "phoneNumber": "71500001",
      "avatarUrl": null,
      "status": "ACTIVE",
      "mustChangePassword": true,
      "lastLoginAt": null,
      "createdAt": "2026-12-04T18:00:00.000Z"
    }
  ],
  "pagination": {
    "limit": 25,
    "nextCursor": null,
    "hasMore": false
  }
}
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Query params con formato inválido o `cursor` corrupto. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | El usuario no tiene rol `ADMIN`. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 3. Actualizar perfil propio

- **Método y ruta:** `PATCH /api/v1/users/me`
- **Quién puede usarlo:** Cualquier usuario autenticado (`ADMIN`, `BRANCH_ADMIN`, `DRIVER`, `PASSENGER`). Solo modifica la cuenta del token actual.
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: application/json`

### Body
```json
{
  "firstName": "Carlos",
  "lastName": "Quispe",
  "phoneCountryCode": "+591",
  "phone": "71500009"
}
```
- `firstName` (`string`, opcional).
- `lastName` (`string`, opcional).
- `phoneCountryCode` (`string`, opcional, default `"+591"`, enviar junto con `phone`).
- `phone` (`string`, opcional, único): se sincroniza en PostgreSQL y en Supabase Auth (`auth.users`).

### Respuesta (`200 OK`)
Devuelve el objeto `UserSummaryView` actualizado (`id`, `role`, `branchId`, `firstName`, `lastName`, `fullName`, `email`, `phone`, `phoneCountryCode`, `phoneNumber`, `avatarUrl`, `status`, `mustChangePassword`, `lastLoginAt`, `createdAt`).

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Campos vacíos/inválidos o formato de celular inválido. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `404` | `NOT_FOUND` | Usuario no encontrado. |
| `409` | `CONFLICT` | El nuevo celular ya pertenece a otra cuenta. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 4. Cambiar estado de un usuario

- **Método y ruta:** `PATCH /api/v1/users/:id/status`
- **Quién puede usarlo:**
  - `ADMIN`: sobre cualquier otro usuario (`BRANCH_ADMIN`, `DRIVER`, `PASSENGER`).
  - `BRANCH_ADMIN`: únicamente sobre `DRIVER` pertenecientes a su misma sucursal.
  - Nadie puede cambiar su propio estado.
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: application/json`
- **Path Params:**
  - `id` (`uuid`, requerido): ID del usuario objetivo.

### Body
```json
{
  "status": "SUSPENDED"
}
```
- `status` (`"ACTIVE" | "INACTIVE" | "SUSPENDED" | "PENDING_VERIFICATION"`, requerido). Si es distinto a `ACTIVE`, bloquea la cuenta en Supabase Auth; si vuelve a `ACTIVE`, la desbloquea.

### Respuesta (`200 OK`)
Devuelve el objeto `UserSummaryView` con el nuevo `status`.

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | `:id` no es UUID, `status` inválido o intento de cambiar su propia cuenta. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Sin rol permitido o `BRANCH_ADMIN` intentando modificar un usuario que no es `DRIVER` de su sucursal. |
| `404` | `NOT_FOUND` | Usuario objetivo no encontrado. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |
