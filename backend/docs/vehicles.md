# Módulo: Vehicles (Vehículos y Catálogo Marca/Modelo)

Base URL: `/api/v1`

Endpoints del **Panel Admin** para gestionar el catálogo global de marcas y modelos (`vehicle-brands`, `vehicle-models`) y el registro/consulta de vehículos por sucursal (`vehicles`), incluyendo filtro de disponibilidad (`onlyAvailable=true`) para emparejar vehículos sin asignar con conductores/móviles.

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
| `400` | `BAD_REQUEST` | `brandId` no es un UUID válido. |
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
  "brandId": "uuid",
  "modelId": "uuid",
  "plate": "2458-XYZ",
  "year": 2021,
  "color": "Blanco Perla"
}
```
- `branchId` (`uuid`, obligatorio para `ADMIN`; opcional para `BRANCH_ADMIN`).
- `brandId` (`uuid`, requerido).
- `modelId` (`uuid`, requerido, debe pertenecer a `brandId`).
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
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Campos inválidos, año fuera de rango, placa inválida o `modelId` no pertenece a `brandId`. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Sin rol permitido, `ADMIN` sin `branchId` o `BRANCH_ADMIN` intentando registrar en otra sucursal. |
| `404` | `NOT_FOUND` | Sucursal, marca o modelo no encontrado. |
| `409` | `CONFLICT` | Ya existe un vehículo registrado con esa placa. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 6. Listar vehículos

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
  - `search` (`string`): busca por placa, marca, modelo o color (ideal para buscador/autocomplete).
  - `limit` (`integer`, `1..100`): límite máximo de resultados para el buscador.

### Body
No requiere.

### Respuesta (`200 OK`)
Arreglo de objetos `VehicleView` (misma estructura que `POST /api/v1/vehicles`).

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` | Parámetros de consulta inválidos. |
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
Objeto `VehicleView`.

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
  "brandId": "uuid",
  "modelId": "uuid",
  "plate": "2458-XYZ",
  "year": 2022,
  "color": "Plata Metálico",
  "status": "MAINTENANCE"
}
```

### Respuesta (`200 OK`)
Objeto `VehicleView` actualizado.

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | `:id` inválido, año/placa inválidos o `modelId` no pertenece a `brandId`. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Sin permisos sobre esa sucursal o rol no permitido. |
| `404` | `NOT_FOUND` | Vehículo, marca o modelo no encontrado. |
| `409` | `CONFLICT` | Ya existe otro vehículo con esa placa. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |
