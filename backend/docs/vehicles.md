# Módulo: Vehicles (Vehículos y Catálogo Marca/Modelo)

Base URL: `/api/v1`

Endpoints del **Panel Admin** para gestionar el catálogo global de marcas y modelos (`vehicle-brands`, `vehicle-models`) y el registro/consulta paginada de vehículos por sucursal (`vehicles`), incluyendo filtro de disponibilidad (`onlyAvailable=true`) y búsqueda por placa.

---

## 1. Listar marcas de vehículos

- **Método y ruta:** `GET /api/v1/vehicle-brands`
- **Quién puede usarlo:** `ADMIN` y `BRANCH_ADMIN`.
- **Headers:**
  - `Authorization: Bearer <accessToken>`

### Body
No requiere.

### Respuesta (`200 OK`)
```json
[
  {
    "id": "uuid",
    "name": "Toyota",
    "createdAt": "2026-11-30T17:00:00.000Z"
  }
]
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` | Rol no permitido. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 2. Crear marca de vehículo

- **Método y ruta:** `POST /api/v1/vehicle-brands`
- **Quién puede usarlo:** `ADMIN` y `BRANCH_ADMIN`.
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: application/json`

### Body
```json
{
  "name": "Toyota"
}
```
- `name` (`string`, requerido, único sin distinguir mayúsculas/minúsculas).

### Respuesta (`201 Created`)
```json
{
  "id": "uuid",
  "name": "Toyota",
  "createdAt": "2026-11-30T17:00:00.000Z"
}
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Nombre vacío o inválido. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` | Rol no permitido. |
| `409` | `CONFLICT` | Ya existe una marca con ese nombre. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 3. Listar modelos de vehículos

- **Método y ruta:** `GET /api/v1/vehicle-models`
- **Quién puede usarlo:** `ADMIN` y `BRANCH_ADMIN`.
- **Headers:**
  - `Authorization: Bearer <accessToken>`
- **Query Params (opcional):**
  - `brandId` (`uuid`): filtra los modelos pertenecientes a la marca seleccionada (cascada Marca → Modelo).

### Body
No requiere.

### Respuesta (`200 OK`)
```json
[
  {
    "id": "uuid",
    "brandId": "uuid",
    "brandName": "Toyota",
    "name": "Corolla",
    "createdAt": "2026-11-30T17:00:00.000Z"
  }
]
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | `brandId` no es un UUID válido. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` | Rol no permitido. |
| `404` | `NOT_FOUND` | La marca indicada en `brandId` no existe. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 4. Crear modelo de vehículo

- **Método y ruta:** `POST /api/v1/vehicle-models`
- **Quién puede usarlo:** `ADMIN` y `BRANCH_ADMIN`.
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: application/json`

### Body
```json
{
  "brandId": "uuid",
  "name": "Corolla"
}
```
- `brandId` (`uuid`, requerido): marca existente.
- `name` (`string`, requerido, único por marca sin distinguir mayúsculas/minúsculas).

### Respuesta (`201 Created`)
```json
{
  "id": "uuid",
  "brandId": "uuid",
  "brandName": "Toyota",
  "name": "Corolla",
  "createdAt": "2026-11-30T17:00:00.000Z"
}
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | `brandId` o `name` inválido. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` | Rol no permitido. |
| `404` | `NOT_FOUND` | La marca indicada no existe. |
| `409` | `CONFLICT` | Ya existe ese modelo para esa marca. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 5. Registrar vehículo

- **Método y ruta:** `POST /api/v1/vehicles`
- **Quién puede usarlo:** `ADMIN` (debe enviar `branchId`) y `BRANCH_ADMIN` (se asigna automáticamente a su propia sucursal).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: application/json`

### Body
```json
{
  "branchId": "uuid",
  "modelId": "uuid",
  "plate": "2458-XYZ",
  "year": 2021,
  "color": "Blanco Perla"
}
```
- `branchId` (`uuid`, obligatorio para `ADMIN`; opcional para `BRANCH_ADMIN`).
- `modelId` (`uuid`, requerido): el backend deduce y asigna automáticamente la marca (`brandId`) asociada a ese modelo.
- `plate` (`string`, requerido, única normalizada sin espacios/guiones).
- `year` (`integer`, requerido, entre `1950` y el año actual + 1).
- `color` (`string`, requerido).

*(Las fotos del vehículo se suben con `POST /api/v1/uploads/vehicle-photo/:vehicleId/:tag` usando los tags `FRONT`, `BACK`, `SIDE_LEFT`, `SIDE_RIGHT`, `INTERIOR`, `PLATE`.)*

### Respuesta (`201 Created`)
```json
{
  "id": "uuid",
  "branchId": "uuid",
  "brandId": "uuid",
  "brandName": "Toyota",
  "modelId": "uuid",
  "modelName": "Corolla",
  "plate": "2458-XYZ",
  "year": 2021,
  "color": "Blanco Perla",
  "photoUrl": null,
  "photos": [
    {
      "tag": "FRONT",
      "photoUrl": "https://...",
      "updatedAt": "2026-11-30T17:00:00.000Z"
    },
    {
      "tag": "PLATE",
      "photoUrl": "https://...",
      "updatedAt": "2026-11-30T17:00:00.000Z"
    }
  ],
  "status": "ACTIVE",
  "isAssigned": false,
  "createdAt": "2026-11-30T17:00:00.000Z",
  "updatedAt": "2026-11-30T17:00:00.000Z"
}
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Campos inválidos, año fuera de rango o placa inválida. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Sin rol permitido, `ADMIN` sin `branchId` o `BRANCH_ADMIN` intentando registrar en otra sucursal. |
| `404` | `NOT_FOUND` | Sucursal o modelo no encontrado. |
| `409` | `CONFLICT` | Ya existe un vehículo registrado con esa placa. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 6. Listar y buscar vehículos por placa (paginación por cursor)

- **Método y ruta:** `GET /api/v1/vehicles`
- **Quién puede usarlo:** `ADMIN` (ve todos o filtra por `branchId`) y `BRANCH_ADMIN` (siempre filtrado a su propia sucursal).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
- **Query Params (opcionales):**
  - `branchId` (`uuid`): solo aplica para `ADMIN`.
  - `onlyAvailable` (`boolean`): si es `true`, devuelve únicamente vehículos `status = 'ACTIVE'` y `isAssigned = false` (listos para emparejar con un conductor/móvil).
  - `status` (`"ACTIVE" | "INACTIVE" | "MAINTENANCE"`): ignorado si `onlyAvailable=true`.
  - `brandId` (`uuid`).
  - `modelId` (`uuid`).
  - `search` (`string`): busca únicamente por **placa** (`plate`, respaldado por índice `pg_trgm`).
  - `limit` (`integer`, `1..100`, default `25`): cantidad de registros por página (recomendado: `25`, `50` o `100`).
  - `cursor` (`string`): token opaco Base64URL devuelto en `pagination.nextCursor` para pedir la siguiente página.

### Body
No requiere.

### Respuesta (`200 OK`)
DTO liviano optimizado para tabla y buscador (no incluye el arreglo `photos[]`; solo la portada `photoUrl`):
```json
{
  "data": [
    {
      "id": "uuid",
      "plate": "2458-XYZ",
      "brandName": "Toyota",
      "modelName": "Corolla",
      "year": 2021,
      "color": "Blanco Perla",
      "photoUrl": "https://... | null",
      "status": "ACTIVE",
      "isAssigned": false
    }
  ],
  "pagination": {
    "limit": 25,
    "nextCursor": "eyJjcmVhdGVkQXQiOiIyMDI2LTExLTMwVDE3OjAwOjAwLjAwMFoiLCJpZCI6InV1aWQifQ",
    "hasMore": true
  }
}
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Parámetros de consulta o `cursor` inválidos. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Rol no permitido. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 7. Detalle de vehículo

- **Método y ruta:** `GET /api/v1/vehicles/:id`
- **Quién puede usarlo:** `ADMIN` (cualquiera) y `BRANCH_ADMIN` (solo de su sucursal).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
- **Path Params:**
  - `id` (`uuid`, requerido).

### Body
No requiere.

### Respuesta (`200 OK`)
Objeto `VehicleView` completo (incluyendo `branchId`, `brandId`, `modelId` y todas las fotos etiquetadas en `photos[]`).

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` | `:id` no es UUID. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Sin permisos sobre esa sucursal o rol no permitido. |
| `404` | `NOT_FOUND` | Vehículo no encontrado. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 8. Actualizar vehículo

- **Método y ruta:** `PATCH /api/v1/vehicles/:id`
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
  "modelId": "uuid",
  "plate": "2458-XYZ",
  "year": 2022,
  "color": "Plata Metálico",
  "status": "MAINTENANCE"
}
```
*(Si se envía `modelId`, actualiza automáticamente `brandId` según la marca del nuevo modelo.)*

### Respuesta (`200 OK`)
Objeto `VehicleView` actualizado.

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | `:id` inválido o año/placa inválidos. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Sin permisos sobre esa sucursal o rol no permitido. |
| `404` | `NOT_FOUND` | Vehículo o modelo no encontrado. |
| `409` | `CONFLICT` | Ya existe otro vehículo con esa placa. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |


---

## 9. Verificar placa de un vehículo (`TAXI-3`)

- **Método y ruta:** `PATCH /api/v1/vehicles/:id/verify-plate`
- **Quién puede usarlo:** `ADMIN` (cualquiera) y `BRANCH_ADMIN` (solo vehículos de su sucursal).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: application/json`

### Body
```json
{
  "status": "APPROVED",
  "notes": "Placa verificada correctamente contra la fotografía cargada"
}
```
- `status` (`"PENDING" | "APPROVED" | "REJECTED"`, requerido). Para pasar a `APPROVED`, el vehículo debe tener una foto `PLATE` vigente cargada.
- `notes` (`string`, opcional).

### Comportamiento automático en Kardex y Fotos (`TAXI-3`)
- Registra automáticamente un movimiento `PLATE_VERIFICATION_CHANGE` en `vehicle_kardex`.
- Al editar campos en `PATCH /api/v1/vehicles/:id` (`modelId`/marca, `plate`, `year`, `color`, `status`), se crea **un registro `VEHICLE_EDIT` por cada campo modificado** con `changedField`, `previousValue` y `newValue`.
- Si cambia la placa (`plate`), la foto `PLATE` vigente se archiva (`is_current = false`) **sin borrarse del Storage**, se referencia su `id` en `previousPhoto` del kardex, y `plateVerificationStatus` vuelve automáticamente a `PENDING` para que el worker/admin verifique la nueva foto.
- Al subir una foto `PLATE` o `FRONT` en `POST /api/v1/uploads/vehicle-photo/:vehicleId/:tag`, la foto anterior también se archiva sin borrarse del Storage y se registra `PHOTO_UPDATE` en el kardex con `previousPhoto` y `newPhoto`. Las demás fotos (`BACK`, `SIDE_LEFT`, `SIDE_RIGHT`, `INTERIOR`) se reemplazan normalmente.
