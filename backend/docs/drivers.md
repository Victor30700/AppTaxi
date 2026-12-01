# Módulo: Drivers (Gestión Administrativa de Conductores)

Base URL: `/api/v1/drivers`

Endpoints del **Panel Admin** para alta, consulta, edición y verificación documental de conductores.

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
  "phone": "72011223",
  "password": "Conductor2026*",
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
- `email` (`string`, opcional, único).
- `phone` (`string`, requerido, único).
- `password` (`string`, requerido, mínimo 6 caracteres).
- `birthDate` (`YYYY-MM-DD`, requerido, mayor o igual a 18 años).
- `ciNumber` (`string`, requerido).
- `ciComplement` (`string`, opcional).
- `ciIssuedDept` (`"LP" | "CB" | "SC" | "OR" | "PT" | "TJ" | "CH" | "BE" | "PD"`, requerido).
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
    "avatarUrl": null,
    "status": "ACTIVE",
    "lastLoginAt": null,
    "createdAt": "2026-11-30T16:00:00.000Z"
  },
  "profile": {
    "userId": "uuid",
    "branchId": "uuid",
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

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Datos inválidos, menor de 18 años, formato de CI o celular incorrecto. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Sin rol permitido, `ADMIN` sin `branchId`, o `BRANCH_ADMIN` intentando registrar en otra sucursal. |
| `404` | `NOT_FOUND` | Sucursal no encontrada. |
| `409` | `CONFLICT` | Celular, correo o combinación de CI (`ciNumber + ciComplement + ciIssuedDept`) ya registrada. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 2. Listar conductores

- **Método y ruta:** `GET /api/v1/drivers`
- **Quién puede usarlo:** `ADMIN` (ve todos o filtra por `branchId`) y `BRANCH_ADMIN` (siempre filtrado a su propia sucursal).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
- **Query Params (opcionales):**
  - `branchId` (`uuid`): solo aplica para `ADMIN`.
  - `verificationStatus` (`"PENDING" | "APPROVED" | "REJECTED"`).
  - `onlyAvailable` (`boolean`): si es `true`, devuelve únicamente conductores `ACTIVE` sin móvil activo asignado.
  - `search` (`string`): busca por nombre, apellido, nombre completo, número de CI o celular (ideal para buscador/autocomplete).
  - `limit` (`integer`, `1..100`): límite máximo de resultados.

### Body
No requiere.

### Respuesta (`200 OK`)
Arreglo de objetos `{ user, profile }` (misma estructura que `POST /api/v1/drivers`, con `ciFrontUrl` y `ciBackUrl` firmadas por 5 minutos si ya fueron subidas).

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` | Query params con formato inválido. |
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
Objeto `{ user, profile }` con `ciFrontUrl` y `ciBackUrl` firmadas temporalmente (300 s).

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
- **Quién puede usarlo:** `ADMIN` (cualquiera) y `BRANCH_ADMIN` (solo de su sucursal).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: application/json`
- **Path Params:**
  - `id` (`uuid`, requerido).

### Body
Todos los campos son opcionales:
```json
{
  "firstName": "Juan Pablo",
  "lastName": "Mamani Condori",
  "phone": "72011224",
  "birthDate": "1992-05-14",
  "ciNumber": "8345120",
  "ciComplement": "1A",
  "ciIssuedDept": "LP",
  "address": "Zona Miraflores, Calle 3 #45",
  "affiliateType": "SOCIO_TITULAR"
}
```
*(Si se envía `phone`, también se sincroniza en Supabase Auth `auth.users`.)*

### Respuesta (`200 OK`)
Objeto `{ user, profile }` actualizado.

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | `:id` inválido, datos incorrectos, menor de 18 años o CI inválido. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Sin permisos sobre esa sucursal o rol no permitido. |
| `404` | `NOT_FOUND` | Conductor no encontrado. |
| `409` | `CONFLICT` | Celular o CI ya pertenece a otra cuenta. |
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
