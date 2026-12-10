# Módulo de Kardex (`/api/v1/kardex`)

Registro de auditoría automático de movimientos de flota.

## Kardex de Vehículos (`TAXI-1`)

El kardex de vehículos **no requiere carga manual**: cada vez que un administrador crea o actualiza un móvil (`POST /api/v1/mobile-units` o `PATCH /api/v1/mobile-units/:id`), el backend registra automáticamente el movimiento correspondiente en `taxiapp.vehicle_kardex` dentro de la misma transacción de base de datos.

### Tipos de movimiento (`movementType`)

| Tipo | Cuándo se registra automáticamente | Motivo por defecto (si no se envía `reason`) |
| --- | --- | --- |
| `ENTRY` | Al crear un móvil (`POST /mobile-units`) o reactivarlo (`isActive: true`). | `Asignación de vehículo al móvil #<N>` / `Reactivación y asignación de vehículo al móvil #<N>` |
| `SWAP` | Al cambiar `vehicleId` en `PATCH /mobile-units/:id` con `isTemporaryVehicleReplacement: false` (o sin enviarlo). Actualiza también `primaryVehicle`. | `Cambio definitivo de vehículo en móvil #<N>` |
| `TEMP_REPLACEMENT` | Al cambiar `vehicleId` en `PATCH /mobile-units/:id` con `isTemporaryVehicleReplacement: true`. Conserva el `primaryVehicle` original. | `Reemplazo temporal de vehículo en móvil #<N>` |
| `RETURN_TO_PRIMARY` | Al volver a asignar el `primaryVehicle` del móvil mediante `PATCH /mobile-units/:id`. | `Retorno a vehículo principal en móvil #<N>` |
| `MOBILE_NUMBER_CHANGE` | Al cambiar `mobileNumber` en un móvil activo. | `Cambio de número de móvil de #<ant> a #<nuevo>` |
| `EXIT` | Al dar de baja un móvil (`isActive: false`). | `Baja de vehículo del móvil #<N>` |

---

## 1. Listar Kardex Global de Vehículos

- **Endpoint:** `GET /api/v1/kardex/vehicles`
- **Roles permitidos:** `ADMIN`, `BRANCH_ADMIN`
  - `ADMIN`: puede ver todos los registros o filtrar por `branchId`.
  - `BRANCH_ADMIN`: restringido automáticamente a su propia sucursal.

### Query Parameters

| Parámetro | Tipo | Obligatorio | Descripción |
| --- | --- | --- | --- |
| `branchId` | UUID | No | Filtro de sucursal (solo `ADMIN`). |
| `plate` | string | No | Búsqueda parcial por placa en vehículo principal, entrante o saliente. |
| `brandModel` | string | No | Búsqueda parcial por marca y/o modelo (ej. `Toyota Corolla`) en vehículo principal, entrante o saliente. |
| `reason` | string | No | Búsqueda parcial por motivo del movimiento. |
| `movementType` | enum | No | `ENTRY`, `EXIT`, `SWAP`, `TEMP_REPLACEMENT`, `RETURN_TO_PRIMARY`, `MOBILE_NUMBER_CHANGE`. |
| `fromDate` | date / ISO-8601 | No | Fecha inicial inclusive (`YYYY-MM-DD` toma `00:00:00.000Z`). |
| `toDate` | date / ISO-8601 | No | Fecha final inclusive (`YYYY-MM-DD` toma `23:59:59.999Z`). |
| `cursor` | string | No | Token cursor Base64URL devuelto en `pagination.nextCursor`. |
| `limit` | number | No | Cantidad por página (`1` a `100`, default `25`). |

### Respuesta `200 OK`

```json
{
  "data": [
    {
      "id": "8e8a2f7e-4b01-4a7d-9b92-8b9f7e1c2a11",
      "eventDate": "2026-12-09T23:55:00.000Z",
      "movementType": "TEMP_REPLACEMENT",
      "reason": "Vehículo principal en mantenimiento mecánico",
      "mobileUnitId": "d5d0e3c7-3d21-4f9e-8a6b-111122223333",
      "mobileNumber": "15",
      "previousMobileNumber": null,
      "primaryVehicle": {
        "id": "a1b2c3d4-1111-4222-8333-444455556666",
        "plate": "2458-XYZ",
        "brandName": "Toyota",
        "modelName": "Corolla",
        "brandModel": "Toyota Corolla"
      },
      "incomingVehicle": {
        "id": "b2c3d4e5-1111-4222-8333-444455557777",
        "plate": "3120-ABC",
        "brandName": "Suzuki",
        "modelName": "Swift",
        "brandModel": "Suzuki Swift"
      },
      "outgoingVehicle": {
        "id": "a1b2c3d4-1111-4222-8333-444455556666",
        "plate": "2458-XYZ",
        "brandName": "Toyota",
        "modelName": "Corolla",
        "brandModel": "Toyota Corolla"
      },
      "recordedBy": {
        "id": "11111111-2222-4333-8444-555555555555",
        "fullName": "Admin General"
      }
    }
  ],
  "pagination": {
    "limit": 25,
    "nextCursor": null,
    "hasMore": false
  }
}
```

---

## 2. Consultar Kardex de un Vehículo por Placa

- **Endpoint:** `GET /api/v1/kardex/vehicles/by-plate`
- **Roles permitidos:** `ADMIN`, `BRANCH_ADMIN` (`BRANCH_ADMIN` solo puede consultar vehículos de su propia sucursal; de lo contrario recibe `403`).

### Query Parameters

| Parámetro | Tipo | Obligatorio | Descripción |
| --- | --- | --- | --- |
| `plate` | string | **Sí** | Placa del vehículo (normalizada sin distinguir guiones ni mayúsculas, ej. `2458-XYZ` o `2458xyz`). |
| `fromDate` | date / ISO-8601 | No | Fecha inicial inclusive. |
| `toDate` | date / ISO-8601 | No | Fecha final inclusive. |
| `cursor` | string | No | Token cursor Base64URL para paginación. |
| `limit` | number | No | Cantidad por página (`1` a `100`, default `25`). |

### Respuesta `200 OK`

Retorna la ficha del vehículo (`vehicle`), su asignación actual en un móvil activo (`currentAssignment`, o `null` si el vehículo no está asignado actualmente) y su historial de kardex (`data`) donde el vehículo haya participado como principal, entrante o saliente:

```json
{
  "vehicle": {
    "id": "a1b2c3d4-1111-4222-8333-444455556666",
    "plate": "2458-XYZ",
    "brandName": "Toyota",
    "modelName": "Corolla",
    "year": 2021,
    "color": "Blanco Perla",
    "status": "ACTIVE",
    "isAssigned": true
  },
  "currentAssignment": {
    "mobileUnitId": "d5d0e3c7-3d21-4f9e-8a6b-111122223333",
    "mobileNumber": "15",
    "driver": {
      "id": "99999999-2222-4333-8444-555555555555",
      "fullName": "Juan Pérez"
    }
  },
  "data": [
    {
      "id": "8e8a2f7e-4b01-4a7d-9b92-8b9f7e1c2a11",
      "eventDate": "2026-12-09T23:55:00.000Z",
      "movementType": "ENTRY",
      "reason": "Asignación de vehículo al móvil #15",
      "mobileUnitId": "d5d0e3c7-3d21-4f9e-8a6b-111122223333",
      "mobileNumber": "15",
      "previousMobileNumber": null,
      "primaryVehicle": {
        "id": "a1b2c3d4-1111-4222-8333-444455556666",
        "plate": "2458-XYZ",
        "brandName": "Toyota",
        "modelName": "Corolla",
        "brandModel": "Toyota Corolla"
      },
      "incomingVehicle": {
        "id": "a1b2c3d4-1111-4222-8333-444455556666",
        "plate": "2458-XYZ",
        "brandName": "Toyota",
        "modelName": "Corolla",
        "brandModel": "Toyota Corolla"
      },
      "outgoingVehicle": null,
      "recordedBy": {
        "id": "11111111-2222-4333-8444-555555555555",
        "fullName": "Admin General"
      }
    }
  ],
  "pagination": {
    "limit": 25,
    "nextCursor": null,
    "hasMore": false
  }
}
```

### Errores comunes

- `400 Bad Request`: `plate` faltante, fechas inválidas, `fromDate > toDate` o cursor corrupto.
- `403 Forbidden`: `BRANCH_ADMIN` intentando consultar un vehículo de otra sucursal.
- `404 Not Found`: No existe ningún vehículo con la placa indicada.
