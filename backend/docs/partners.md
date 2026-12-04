# Módulo: Partners (Socios e Inquilinos Propietarios)

Base URL: `/api/v1/partners`

Endpoints del **Panel Admin** para registrar y buscar socios o inquilinos propietarios de línea/vehículo (cuando el propietario del móvil no es el mismo conductor).

---

## 1. Registrar socio / inquilino

- **Método y ruta:** `POST /api/v1/partners`
- **Quién puede usarlo:** `ADMIN` (debe enviar `branchId`) y `BRANCH_ADMIN` (se asigna automáticamente a su propia sucursal).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: application/json`

### Body
```json
{
  "branchId": "uuid",
  "firstName": "Roberto",
  "lastName": "Vargas Torrico",
  "phoneCountryCode": "+591",
  "phone": "71544332",
  "entryDate": "2024-03-15",
  "affiliateType": "SOCIO"
}
```
- `branchId` (`uuid`, obligatorio para `ADMIN`; opcional para `BRANCH_ADMIN`).
- `firstName` (`string`, requerido).
- `lastName` (`string`, requerido).
- `phoneCountryCode` (`string`, opcional, default `"+591"`).
- `phone` (`string`, requerido, único por sucursal; para `+591`, 8 dígitos iniciando en `5`, `6` o `7`).
- `entryDate` (`YYYY-MM-DD`, requerido): fecha de ingreso.
- `affiliateType` (`"SOCIO" | "INQUILINO"`, requerido).

### Respuesta (`201 Created`)
```json
{
  "id": "uuid",
  "branchId": "uuid",
  "firstName": "Roberto",
  "lastName": "Vargas Torrico",
  "fullName": "Roberto Vargas Torrico",
  "phone": "+59171544332",
  "phoneCountryCode": "+591",
  "phoneNumber": "71544332",
  "entryDate": "2024-03-15",
  "affiliateType": "SOCIO",
  "isActive": true,
  "createdAt": "2026-11-30T21:00:00.000Z",
  "updatedAt": "2026-11-30T21:00:00.000Z"
}
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Campos inválidos, celular o fecha mal formados. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Sin permisos sobre la sucursal. |
| `404` | `NOT_FOUND` | Sucursal no encontrada. |
| `409` | `CONFLICT` | Ya existe un socio con ese celular en la sucursal. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 2. Listar y buscar socios (paginación por cursor y autocomplete)

- **Método y ruta:** `GET /api/v1/partners`
- **Quién puede usarlo:** `ADMIN` (ve todos o filtra por `branchId`) y `BRANCH_ADMIN` (siempre filtrado a su sucursal).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
- **Query Params (opcionales):**
  - `branchId` (`uuid`): solo aplica para `ADMIN`.
  - `affiliateType` (`"SOCIO" | "INQUILINO"`).
  - `isActive` (`boolean`).
  - `search` (`string`): busca por nombre, apellido, nombre completo o celular.
  - `limit` (`integer`, `1..100`, default `25`): cantidad de registros por página (recomendado: `25`, `50` o `100`).
  - `cursor` (`string`): token opaco Base64URL devuelto en `pagination.nextCursor` para pedir la siguiente página.

### Body
No requiere.

### Respuesta (`200 OK`)
```json
{
  "data": [
    {
      "id": "uuid",
      "branchId": "uuid",
      "firstName": "Roberto",
      "lastName": "Vargas Torrico",
      "fullName": "Roberto Vargas Torrico",
      "phone": "+59171544332",
      "phoneCountryCode": "+591",
      "phoneNumber": "71544332",
      "entryDate": "2024-03-15",
      "affiliateType": "SOCIO",
      "isActive": true,
      "createdAt": "2026-11-30T21:00:00.000Z",
      "updatedAt": "2026-11-30T21:00:00.000Z"
    }
  ],
  "pagination": {
    "limit": 25,
    "nextCursor": "eyJjcmVhdGVkQXQiOiIyMDI2LTExLTMwVDIxOjAwOjAwLjAwMFoiLCJpZCI6InV1aWQifQ",
    "hasMore": true
  }
}
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Filtros o `cursor` inválidos. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Rol no permitido. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 3. Detalle de socio

- **Método y ruta:** `GET /api/v1/partners/:id`
- **Quién puede usarlo:** `ADMIN` (cualquiera) y `BRANCH_ADMIN` (solo de su sucursal).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
- **Path Params:**
  - `id` (`uuid`, requerido).

### Body
No requiere.

### Respuesta (`200 OK`)
Objeto `PartnerView`.

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` | `:id` no es UUID. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Sin permisos sobre la sucursal. |
| `404` | `NOT_FOUND` | Socio no encontrado. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 4. Actualizar socio

- **Método y ruta:** `PATCH /api/v1/partners/:id`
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
  "firstName": "Roberto",
  "lastName": "Vargas Torrico",
  "phoneCountryCode": "+591",
  "phone": "71544339",
  "entryDate": "2024-03-15",
  "affiliateType": "INQUILINO",
  "isActive": true
}
```

### Respuesta (`200 OK`)
Objeto `PartnerView` actualizado.

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Datos, fecha o UUID inválidos. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Sin permisos sobre la sucursal. |
| `404` | `NOT_FOUND` | Socio no encontrado. |
| `409` | `CONFLICT` | Celular ya registrado en otro socio de la sucursal. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |
