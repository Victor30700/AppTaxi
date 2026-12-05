# Módulo: Drivers (Gestión Administrativa de Conductores)

Base URL: `/api/v1/drivers`

Endpoints del **Panel Admin** para alta, listado paginado por cursor, búsqueda por nombre/CI, detalle, edición y verificación documental de conductores.

---

## 1. Registrar conductor

- **Método y ruta:** `POST /api/v1/drivers`
- **Quién puede usarlo:** `ADMIN` (debe enviar `branchId`) y `BRANCH_ADMIN` (se asigna automáticamente a su propia sucursal).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: application/json`

### Body
```json
{
  "branchId": "uuid",
  "firstName": "Juan Pablo",
  "lastName": "Mamani Condori",
  "email": "juan.conductor@taxiapp.bo",
  "phoneCountryCode": "+591",
  "phone": "72011223",
  "birthDate": "1992-05-14",
  "ciNumber": "8345120",
  "ciComplement": "1A",
  "ciIssuedDept": "LP",
  "address": "Av. 6 de Agosto #1420, Sopocachi",
  "affiliateType": "SOCIO_TITULAR"
}
```
- `branchId` (`uuid`, obligatorio para `ADMIN`; opcional para `BRANCH_ADMIN`).
- `firstName` (`string`, requerido).
- `lastName` (`string`, requerido).
- `email` (`string`, **requerido**, único, validado en entidad `User`): el servidor genera automáticamente una contraseña temporal, marca `mustChangePassword = true` y la envía a este correo vía Brevo (el administrador nunca conoce la contraseña).
- `phoneCountryCode` (`string`, opcional, default `"+591"`).
- `phone` (`string`, requerido, único): para Bolivia (`+591`) exige **8 dígitos comenzando con `5`, `6` o `7`** (validado en entidad/modelo `PhoneNumber`).
- `birthDate` (`YYYY-MM-DD`, requerido, mayor o igual a 18 años).
- `ciNumber` (`string`, requerido, 4–15 dígitos).
- `ciComplement` (`string`, opcional, hasta 6 caracteres alfanuméricos).
- `ciIssuedDept` (`enum BoliviaDepartment`: `"LP" | "CB" | "SC" | "OR" | "PT" | "TJ" | "CH" | "BE" | "PD"`, requerido).
- `address` (`string`, requerido).
- `affiliateType` (`"SOCIO_TITULAR" | "INQUILINO" | "ASALARIADO"`, opcional, default `"SOCIO_TITULAR"`).

### Respuesta (`201 Created`)
```json
{
  "user": {
    "id": "uuid",
    "role": "DRIVER",
    "branchId": "uuid",
    "firstName": "Juan Pablo",
    "lastName": "Mamani Condori",
    "fullName": "Juan Pablo Mamani Condori",
    "email": "juan.conductor@taxiapp.bo",
    "phone": "+59172011223",
    "phoneCountryCode": "+591",
    "phoneNumber": "72011223",
    "avatarUrl": null,
    "status": "ACTIVE",
    "mustChangePassword": true,
    "lastLoginAt": null,
    "createdAt": "2026-11-30T16:00:00.000Z"
  },
  "profile": {
    "birthDate": "1992-05-14",
    "ciNumber": "8345120",
    "ciComplement": "1A",
    "ciIssuedDept": "LP",
    "ciFormatted": "8345120-1A LP",
    "address": "Av. 6 de Agosto #1420, Sopocachi",
    "ciFrontUrl": null,
    "ciBackUrl": null,
    "affiliateType": "SOCIO_TITULAR",
    "verificationStatus": "PENDING",
    "verificationNotes": null,
    "isAvailable": false,
    "dailyQuotaPaidUntil": null,
    "ratingAvg": 5,
    "totalTrips": 0
  }
}
```
- `dailyQuotaPaidUntil` (`ISO-8601 | null`): fecha y hora hasta la cual el conductor tiene pagada su **cuota diaria / hoja de ruta** en la empresa o sindicato para poder recibir viajes. Si es `null` o venció, no está al día con su cuota diaria.

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Datos inválidos, menor de 18 años, formato de correo, CI o celular incorrecto. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Sin rol permitido, `ADMIN` sin `branchId`, o `BRANCH_ADMIN` intentando registrar en otra sucursal. |
| `404` | `NOT_FOUND` | Sucursal no encontrada. |
| `409` | `CONFLICT` | Celular, correo o combinación de CI (`ciNumber + ciComplement + ciIssuedDept`) ya registrada. |
| `500` | `INTERNAL_SERVER_ERROR` | Error al enviar correo de credenciales con Brevo (se revierte el registro automáticamente) o error interno. |

---

## 2. Listar y buscar conductores (paginación por cursor)

- **Método y ruta:** `GET /api/v1/drivers`
- **Quién puede usarlo:** `ADMIN` (ve todos o filtra por `branchId`) y `BRANCH_ADMIN` (siempre filtrado a su propia sucursal).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
- **Query Params (opcionales):**
  - `branchId` (`uuid`): solo aplica para `ADMIN`.
  - `verificationStatus` (`"PENDING" | "APPROVED" | "REJECTED"`).
  - `onlyAvailable` (`boolean`): si es `true`, devuelve únicamente conductores `ACTIVE` sin móvil activo asignado.
  - `search` (`string`): busca por nombre, apellido, nombre completo, número de CI o celular (respaldado por índices `pg_trgm`). Al cambiar `search`, el frontend debe omitir `cursor` para iniciar desde la primera página.
  - `limit` (`integer`, `1..100`, default `25`): cantidad de registros por página (recomendado en tabla: `25`, `50` o `100`).
  - `cursor` (`string`): token opaco Base64URL devuelto en `pagination.nextCursor` para pedir la siguiente página.

### Body
No requiere.

### Respuesta (`200 OK`)
DTO liviano optimizado para tabla y buscador (no genera Signed URLs de CI):
```json
{
  "data": [
    {
      "id": "uuid",
      "firstName": "Juan Pablo",
      "lastName": "Mamani Condori",
      "avatarUrl": "https://... | null",
      "ciNumber": "8345120",
      "ciComplement": "1A",
      "ciIssuedDept": "LP",
      "verificationStatus": "APPROVED",
      "status": "ACTIVE"
    }
  ],
  "pagination": {
    "limit": 25,
    "nextCursor": "eyJjcmVhdGVkQXQiOiIyMDI2LTExLTMwVDE2OjAwOjAwLjAwMFoiLCJpZCI6InV1aWQifQ",
    "hasMore": true
  }
}
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Query params con formato inválido o `cursor` corrupto. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Rol no autorizado. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 3. Detalle de conductor

- **Método y ruta:** `GET /api/v1/drivers/:id`
- **Quién puede usarlo:** `ADMIN` (cualquiera), `BRANCH_ADMIN` (solo de su sucursal) y `DRIVER` (únicamente su propio `:id`). Bloqueado para `PASSENGER`.
- **Headers:**
  - `Authorization: Bearer <accessToken>`
- **Path Params:**
  - `id` (`uuid`, requerido).

### Body
No requiere.

### Respuesta (`200 OK`)
Objeto `{ user, profile }` (misma estructura que `POST /api/v1/drivers`, sin repetir `userId` ni `branchId` dentro de `profile`), con `ciFrontUrl` y `ciBackUrl` firmadas temporalmente por 300 segundos y `dailyQuotaPaidUntil` (vigencia de cuota diaria pagada).

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` | `:id` no es UUID. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Rol no permitido o intento de consultar un conductor fuera de su alcance. |
| `404` | `NOT_FOUND` | Conductor no encontrado. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 4. Actualizar conductor

- **Método y ruta:** `PATCH /api/v1/drivers/:id`
- **Quién puede usarlo:** `ADMIN` (cualquiera, además puede cambiar `branchId`) y `BRANCH_ADMIN` (solo de su sucursal).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: application/json`
- **Path Params:**
  - `id` (`uuid`, requerido).

### Body
Todos los campos son opcionales:
```json
{
  "branchId": "uuid",
  "firstName": "Juan Pablo",
  "lastName": "Mamani Condori",
  "email": "juan.conductor@taxiapp.bo",
  "phoneCountryCode": "+591",
  "phone": "72011224",
  "birthDate": "1992-05-14",
  "ciNumber": "8345120",
  "ciComplement": "1A",
  "ciIssuedDept": "LP",
  "address": "Zona Miraflores, Calle 3 #45",
  "affiliateType": "SOCIO_TITULAR"
}
```
- Si se envía `phone` (con o sin `phoneCountryCode`), se sincroniza en PostgreSQL y en Supabase Auth (`auth.users`).
- Si se envía `email`, se valida y sincroniza en PostgreSQL y en Supabase Auth (`auth.users`).
- Si se envía `branchId` (solo `ADMIN`), traslada al conductor a la sucursal destino y actualiza `app_metadata` en Supabase Auth.

### Respuesta (`200 OK`)
Objeto `{ user, profile }` actualizado.

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | `:id` inválido, datos incorrectos, menor de 18 años, correo/CI/celular inválido o `phoneCountryCode` sin `phone`. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Sin permisos sobre esa sucursal, `BRANCH_ADMIN` intentando cambiar `branchId` o rol no permitido. |
| `404` | `NOT_FOUND` | Conductor o sucursal destino no encontrado. |
| `409` | `CONFLICT` | Correo, celular o CI ya pertenece a otra cuenta. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 5. Verificar documentación del conductor

- **Método y ruta:** `PATCH /api/v1/drivers/:id/verify`
- **Quién puede usarlo:** `ADMIN` (cualquiera) y `BRANCH_ADMIN` (solo de su sucursal).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: application/json`
- **Path Params:**
  - `id` (`uuid`, requerido).

### Body
```json
{
  "status": "APPROVED",
  "notes": "CI anverso y reverso legibles y vigentes."
}
```
- `status` (`"PENDING" | "APPROVED" | "REJECTED"`, requerido).
- `notes` (`string`, opcional).

### Respuesta (`200 OK`)
Objeto `{ user, profile }` con `verificationStatus` y `verificationNotes` actualizados.

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` | `:id` no es UUID o `status` inválido. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Sin permisos sobre esa sucursal o rol no permitido. |
| `404` | `NOT_FOUND` | Conductor no encontrado. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |
