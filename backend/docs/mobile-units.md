# Módulo: Mobile Units (Móviles, Grupos A–Z y Tipos de Móvil)

Base URL: `/api/v1`

Endpoints del **Panel Admin** para emparejar un **conductor** disponible con un **vehículo** disponible en un **Móvil** (`mobile_units`), incluyendo catálogos de **Grupos** (`Grupo A` .. `Grupo Z`), **Tipos de Móvil** (`Automóvil`, `Minivan`, `Carga`, `Vagoneta`) y consulta de **números de móvil disponibles**.

---

## 1. Listar grupos de móviles (`Grupo A` .. `Grupo Z`)

- **Método y ruta:** `GET /api/v1/mobile-groups`
- **Quién puede usarlo:** `ADMIN` y `BRANCH_ADMIN`.
- **Headers:**
  - `Authorization: Bearer <accessToken>`

### Body
No requiere.

### Respuesta (`200 OK`)
```json
[
  { "id": "uuid", "code": "A", "name": "Grupo A", "rangeStart": 0, "rangeEnd": 17, "rangeLabel": "00-17", "isActive": true },
  { "id": "uuid", "code": "B", "name": "Grupo B", "rangeStart": 18, "rangeEnd": 34, "rangeLabel": "18-34", "isActive": true }
]
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` | Rol no permitido. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 2. Crear / Editar grupo de móvil

> **Decisión de producto (Grupos flexibles):** La operación utiliza **grupos con numeración flexible** (sin rangos fijos obligatorios). Cualquier número de móvil puede pertenecer a cualquier grupo para permitir balancear turnos sin obligar a cambiar el número pintado en el vehículo. El frontend **NO debe enviar** `rangeStart` ni `rangeEnd` (quedan en `null` por defecto) y **no requiere cambios** en los formularios de creación/edición de móviles. Los campos `rangeStart`/`rangeEnd` se conservan en el backend únicamente como soporte opcional a futuro.

- **Crear:** `POST /api/v1/mobile-groups` (`ADMIN`, `BRANCH_ADMIN`)
- **Editar:** `PATCH /api/v1/mobile-groups/:id` (`ADMIN`, `BRANCH_ADMIN`) — permite actualizar `name` e `isActive` (y opcionalmente `rangeStart`/`rangeEnd` solo si a futuro se activara el modo por rangos).
- **Números disponibles:** `GET /api/v1/mobile-units/available-numbers` sigue funcionando igual con `branchId`, `from` (ahora soporta `>= 0`) y `to` (el parámetro `groupId` es estrictamente opcional).

### Body (`POST`)
```json
{
  "code": "AA",
  "name": "Grupo AA"
}
```
- `code` (`string`, requerido, único).
- `name` (`string`, opcional; por defecto `"Grupo <code>"`).
- `rangeStart` / `rangeEnd` (`number | null`, **opcionales — no enviar desde frontend** en modo flexible).

### Respuesta (`201 Created`)
```json
{
  "id": "uuid",
  "code": "AA",
  "name": "Grupo AA",
  "rangeStart": null,
  "rangeEnd": null,
  "rangeLabel": null,
  "isActive": true
}
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Código inválido o mayor a 20 caracteres. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` | Rol no permitido. |
| `409` | `CONFLICT` | Ya existe un grupo con ese código. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 3. Listar tipos de móvil

- **Método y ruta:** `GET /api/v1/mobile-types`
- **Quién puede usarlo:** `ADMIN` y `BRANCH_ADMIN`.
- **Headers:**
  - `Authorization: Bearer <accessToken>`

### Body
No requiere.

### Respuesta (`200 OK`)
```json
[
  { "id": "uuid", "name": "Automóvil", "description": "Vehículo sedán o hatchback estándar", "isActive": true },
  { "id": "uuid", "name": "Carga", "description": "Vehículo habilitado para transporte de carga liviana", "isActive": true },
  { "id": "uuid", "name": "Minivan", "description": "Vehículo familiar de mayor capacidad de pasajeros", "isActive": true },
  { "id": "uuid", "name": "Vagoneta", "description": "Vehículo tipo vagoneta / SUV con maletero amplio", "isActive": true }
]
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` | Rol no permitido. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 4. Crear tipo de móvil

- **Método y ruta:** `POST /api/v1/mobile-types`
- **Quién puede usarlo:** `ADMIN` y `BRANCH_ADMIN`.
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: application/json`

### Body
```json
{
  "name": "Camioneta",
  "description": "Vehículo tipo camioneta 4x4"
}
```

### Respuesta (`201 Created`)
```json
{
  "id": "uuid",
  "name": "Camioneta",
  "description": "Vehículo tipo camioneta 4x4",
  "isActive": true
}
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Nombre inválido. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` | Rol no permitido. |
| `409` | `CONFLICT` | Ya existe un tipo con ese nombre. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 5. Consultar números de móvil disponibles

- **Método y ruta:** `GET /api/v1/mobile-units/available-numbers`
- **Quién puede usarlo:** `ADMIN` (debe enviar `branchId`) y `BRANCH_ADMIN` (usa su sucursal automáticamente).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
- **Query Params:**
  - `branchId` (`uuid`, obligatorio para `ADMIN`).
  - `from` (`integer`, opcional, default `1`).
  - `to` (`integer`, opcional, default `100`, rango máximo 500).

### Body
No requiere.

### Respuesta (`200 OK`)
```json
{
  "branchId": "uuid",
  "from": 1,
  "to": 100,
  "occupiedNumbers": ["1", "15"],
  "availableNumbers": ["2", "3", "4"]
}
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Rango inválido (`from < 1`, `to < from` o rango > 500). |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Sin permisos sobre la sucursal. |
| `404` | `NOT_FOUND` | Sucursal no encontrada. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 6. Crear nuevo móvil (Emparejar Conductor + Vehículo)

- **Método y ruta:** `POST /api/v1/mobile-units`
- **Quién puede usarlo:** `ADMIN` (debe enviar `branchId`) y `BRANCH_ADMIN` (usa su propia sucursal).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: application/json`

### Body
```json
{
  "branchId": "uuid",
  "mobileNumber": "15",
  "driverId": "uuid",
  "vehicleId": "uuid",
  "groupId": "uuid",
  "mobileTypeId": "uuid",
  "driverIsOwner": true,
  "ownerPartnerId": null,
  "ownerDriverId": null,
  "entryDate": "2026-11-30",
  "affiliateType": "SOCIO",
  "reason": "Asignación inicial de vehículo al móvil #15"
}
```
- `branchId` (`uuid`, obligatorio para `ADMIN`; opcional para `BRANCH_ADMIN`).
- `mobileNumber` (`string`, requerido, único entre móviles activos de la sucursal).
- `driverId` (`uuid`, requerido): conductor activo y sin móvil activo asignado.
- `vehicleId` (`uuid`, requerido): vehículo `ACTIVE` y `isAssigned = false` (al crearse se marca automáticamente `isAssigned = true` y `primaryVehicle` igual a este vehículo).
- `groupId` (`uuid`, requerido): ID de `mobile_groups`.
- `mobileTypeId` (`uuid`, requerido): ID único de `mobile_types`.
- `driverIsOwner` (`boolean`, requerido): `true` si el propietario es el mismo conductor; `false` si pertenece a otra persona (socio externo o bien otro conductor ya registrado).
- `ownerPartnerId` (`uuid | null`): ID de socio externo (`partners.id`) cuando `driverIsOwner = false` y el propietario NO es conductor. Mutuamente excluyente con `ownerDriverId`.
- `ownerDriverId` (`uuid | null`): ID de conductor propietario (`users.id`) cuando `driverIsOwner = false` y el propietario es otro conductor ya registrado en la misma sucursal (sin necesidad de duplicarlo en `partners`). Mutuamente excluyente con `ownerPartnerId`.
- `entryDate` (`YYYY-MM-DD`, requerido): fecha de ingreso.
- `affiliateType` (`"SOCIO" | "INQUILINO"`, requerido).
- `reason` (`string`, opcional): motivo para el registro automático `ENTRY` en el **Kardex de Vehículos** (si se omite, se registra `"Asignación de vehículo al móvil #<N>"`).

### Respuesta (`201 Created`)
```json
{
  "id": "uuid",
  "branchId": "uuid",
  "mobileNumber": "15",
  "driver": {
    "id": "uuid",
    "firstName": "Juan Pablo",
    "lastName": "Mamani Condori",
    "fullName": "Juan Pablo Mamani Condori",
    "phone": "+59172011223",
    "ciFormatted": "8345120-1A LP"
  },
  "vehicle": {
    "id": "uuid",
    "plate": "2458-XYZ",
    "brandName": "Toyota",
    "modelName": "Corolla",
    "year": 2021,
    "color": "Blanco Perla",
    "photoUrl": "https://..."
  },
  "primaryVehicle": {
    "id": "uuid",
    "plate": "2458-XYZ",
    "brandName": "Toyota",
    "modelName": "Corolla"
  },
  "group": {
    "id": "uuid",
    "code": "A",
    "name": "Grupo A"
  },
  "mobileType": {
    "id": "uuid",
    "name": "Automóvil"
  },
  "owner": {
    "driverIsOwner": true,
    "ownerType": "DRIVER",
    "partnerId": null,
    "ownerDriverId": "uuid",
    "firstName": "Juan Pablo",
    "lastName": "Mamani Condori",
    "fullName": "Juan Pablo Mamani Condori",
    "phone": "+59172011223",
    "entryDate": "2026-11-30",
    "affiliateType": "SOCIO"
  },
  "isActive": true,
  "canReceiveTrips": false,
  "tripBlockingReasons": [
    "Carnet del conductor pendiente de verificación.",
    "Placa del vehículo pendiente de verificación."
  ],
  "createdAt": "2026-11-30T21:00:00.000Z",
  "updatedAt": "2026-11-30T21:00:00.000Z"
}
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Datos inválidos, conductor/vehículo inactivo o de otra sucursal, falta `ownerPartnerId` o `ownerDriverId` cuando `driverIsOwner = false`, o se enviaron ambos a la vez. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Sin permisos sobre la sucursal. |
| `404` | `NOT_FOUND` | Sucursal, conductor, vehículo, grupo, tipo de móvil o socio no encontrado. |
| `409` | `CONFLICT` | Número de móvil ocupado, conductor ya asignado a otro móvil activo o vehículo ya asignado. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 7. Listar y buscar móviles (paginación por cursor)

- **Método y ruta:** `GET /api/v1/mobile-units`
- **Quién puede usarlo:** `ADMIN` (ve todos o filtra por `branchId`) y `BRANCH_ADMIN` (siempre filtrado a su sucursal).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
- **Query Params (opcionales):**
  - `branchId` (`uuid`): solo aplica para `ADMIN`.
  - `groupId` (`uuid`).
  - `mobileTypeId` (`uuid`).
  - `isActive` (`boolean`).
  - `search` (`string`): busca únicamente por **número de móvil**, **placa** o **CI del conductor** (respaldado por índices `pg_trgm`).
  - `limit` (`integer`, `1..100`, default `25`): cantidad de registros por página (recomendado: `25`, `50` o `100`).
  - `cursor` (`string`): token opaco Base64URL devuelto en `pagination.nextCursor` para pedir la siguiente página.

### Body
No requiere.

### Respuesta (`200 OK`)
DTO liviano optimizado para tabla (para ficha completa usar `GET /api/v1/mobile-units/:id`):
```json
{
  "data": [
    {
      "id": "uuid",
      "mobileNumber": "15",
      "firstName": "Juan Pablo",
      "lastName": "Mamani Condori",
      "plate": "2458-XYZ",
      "groupCode": "A",
      "groupName": "Grupo A"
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

## 8. Detalle de móvil

- **Método y ruta:** `GET /api/v1/mobile-units/:id`
- **Quién puede usarlo:** `ADMIN` (cualquiera) y `BRANCH_ADMIN` (solo de su sucursal).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
- **Path Params:**
  - `id` (`uuid`, requerido).

### Body
No requiere.

### Respuesta (`200 OK`)
Objeto `MobileUnitView`.

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` | `:id` no es UUID. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Sin permisos sobre la sucursal. |
| `404` | `NOT_FOUND` | Móvil no encontrado. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 9. Actualizar o desactivar móvil

- **Método y ruta:** `PATCH /api/v1/mobile-units/:id`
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
  "mobileNumber": "16",
  "driverId": "uuid",
  "vehicleId": "uuid",
  "groupId": "uuid",
  "mobileTypeId": "uuid",
  "driverIsOwner": false,
  "ownerPartnerId": "uuid",
  "ownerDriverId": null,
  "entryDate": "2026-11-30",
  "affiliateType": "INQUILINO",
  "isActive": false,
  "isTemporaryVehicleReplacement": false,
  "reason": "Cambio definitivo de vehículo por renovación"
}
```
*(Cambiar `vehicleId` o poner `isActive: false` libera automáticamente `isAssigned = false` en el vehículo anterior y registra automáticamente el movimiento en el **Kardex de Vehículos**. Si `isTemporaryVehicleReplacement: true`, se registra `TEMP_REPLACEMENT` y se conserva `primaryVehicle`; si se vuelve al `primaryVehicle`, se detecta automáticamente `RETURN_TO_PRIMARY`.)*

### Respuesta (`200 OK`)
Objeto `MobileUnitView` actualizado.

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Datos o UUID inválidos, o falta `ownerPartnerId` cuando `driverIsOwner = false`. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Sin permisos sobre la sucursal. |
| `404` | `NOT_FOUND` | Móvil o entidad relacionada no encontrada. |
| `409` | `CONFLICT` | Número de móvil, conductor o vehículo ya ocupado por otro móvil activo. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |
