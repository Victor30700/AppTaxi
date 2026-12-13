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
| `VEHICLE_EDIT` | Por **cada campo editado** en `PATCH /vehicles/:id` (`brand`, `model`, `plate`, `year`, `color`, `status`). | `Edición de <campo> del vehículo: <ant> → <nuevo> (móvil #<N>)` |
| `PHOTO_UPDATE` | Al subir o actualizar la foto `PLATE` o `FRONT` (se archiva la foto anterior sin borrarla del Storage y se referencian `previousPhoto` y `newPhoto` por ID). | `Actualización de foto de placa/frontal del vehículo (móvil #<N>)` |
| `PLATE_VERIFICATION_CHANGE` | Al cambiar el estado de verificación de placa (`PATCH /vehicles/:id/verify-plate`) o al reiniciarse automáticamente a `PENDING` por cambio de placa o nueva foto `PLATE`. | `Cambio de estado de verificación de placa: <ant> → <nuevo> (móvil #<N>)` |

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
      "changedField": null,
      "previousValue": null,
      "newValue": null,
      "previousPhoto": null,
      "newPhoto": null,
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
    "plateVerificationStatus": "APPROVED",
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


---

## Kardex de Conductores (`TAXI-2`)

Al igual que el kardex de vehículos, el kardex de conductores **se registra automáticamente** dentro de la misma transacción de base de datos al crear o editar móviles (`POST /api/v1/mobile-units` y `PATCH /api/v1/mobile-units/:id`).

### Tipos de movimiento (`movementType`)

| Tipo | Etiqueta UI sugerida | Cuándo se registra automáticamente | Motivo por defecto (si no se envía `reason`) |
| --- | --- | --- | --- |
| `ENTRY` | Entrada | Al crear un móvil (`POST /mobile-units`) o reactivarlo (`isActive: true`). | `Asignación de conductor al móvil #<N>` / `Reactivación y asignación de conductor al móvil #<N>` |
| `SWAP` | Intercambio | Al cambiar `driverId` en un móvil activo (`PATCH /mobile-units/:id`). | `Cambio de conductor en móvil #<N>` |
| `EXIT` | Salida | Al dar de baja un móvil (`isActive: false`). | `Retiro de conductor del móvil #<N>` |
| `MOBILE_NUMBER_CHANGE` | Cambio de móvil | Al cambiar `mobileNumber` en un móvil activo. | `Cambio de número de móvil de #<ant> a #<nuevo>` |
| `DRIVER_EDIT` | Edición de datos | Por **cada campo importante editado** en `PATCH /drivers/:id` (`phone`, `email`, `birth_date`, `address`, `affiliate_type`, `ci_number`, `ci_complement`, `ci_issued_dept`). Si cambia `ci_number` o `ci_complement`, archiva las fotos de CI sin borrarlas del Storage, limpia las fotos vigentes para pedir nuevas y reinicia la verificación a `PENDING`. Si solo cambia `ci_issued_dept` (expedido), únicamente se registra en el kardex sin afectar fotos ni verificación. | `Edición de <campo> del conductor: <ant> → <nuevo> (móvil #<N>)` |
| `DOCUMENT_UPDATE` | Foto de CI | Al subir/actualizar foto `ci-front` o `ci-back` (`POST /uploads/driver-ci/:driverId/:side`), o al archivarse el reverso por cambio de CI. Las fotos históricas nunca se borran del Storage y se devuelven con `signedUrl` en `previousDocument` / `newDocument`. | `Actualización de foto anverso/reverso de CI del conductor (móvil #<N>)` |
| `VERIFICATION_CHANGE` | Verificación CI | Al aprobar/rechazar/poner pendiente en `PATCH /drivers/:id/verify` o al reiniciarse automáticamente a `PENDING` por cambio de CI o nueva foto de carnet. | `Cambio de estado de verificación de CI: <ant> → <nuevo> (móvil #<N>)` |

---

## 3. Listar Kardex de Conductores

- **Endpoint:** `GET /api/v1/kardex/drivers`
- **Roles permitidos:** `ADMIN`, `BRANCH_ADMIN`
  - `ADMIN`: puede ver todos los registros o filtrar por `branchId`.
  - `BRANCH_ADMIN`: restringido automáticamente a su propia sucursal.

### Query Parameters

| Parámetro | Tipo | Obligatorio | Descripción |
| --- | --- | --- | --- |
| `branchId` | UUID | No | Filtro de sucursal (solo `ADMIN`). |
| `driverId` | UUID | No | Filtra movimientos donde el conductor participe como `incomingDriver` o `outgoingDriver`. |
| `mobileUnitId` | UUID | No | Filtra el historial de un móvil específico por su UUID. |
| `mobileNumber` | string | No | Filtra el historial por número de móvil exacto (coincide con número actual o anterior; ideal para *Historial por Móvil*). |
| `movementType` | enum | No | `ENTRY`, `EXIT`, `SWAP`, `MOBILE_NUMBER_CHANGE`. |
| `search` | string | No | Búsqueda general por nombre completo del conductor (entrante o saliente), CI o número de móvil. |
| `fromDate` | date / ISO-8601 | No | Fecha inicial inclusive (`YYYY-MM-DD` toma `00:00:00.000Z`). |
| `toDate` | date / ISO-8601 | No | Fecha final inclusive (`YYYY-MM-DD` toma `23:59:59.999Z`). |
| `cursor` | string | No | Token cursor Base64URL devuelto en `pagination.nextCursor`. |
| `limit` | number | No | Cantidad por página (`1` a `100`, default `25`). |

### Respuesta `200 OK`

```json
{
  "data": [
    {
      "id": "5b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e",
      "eventDate": "2026-12-09T23:55:00.000Z",
      "movementType": "SWAP",
      "reason": "Cambio de conductor en móvil #207",
      "changedField": null,
      "previousValue": null,
      "newValue": null,
      "previousDocument": null,
      "newDocument": null,
      "mobileUnitId": "d5d0e3c7-3d21-4f9e-8a6b-111122223333",
      "mobileNumber": "207",
      "previousMobileNumber": null,
      "incomingDriver": {
        "id": "11111111-1111-4111-8111-111111111111",
        "fullName": "Miranda Lopez Adenul",
        "ciNumber": "8345120"
      },
      "outgoingDriver": {
        "id": "22222222-2222-4222-8222-222222222222",
        "fullName": "Lira Cruz Javier Orlando",
        "ciNumber": "7123456"
      },
      "recordedBy": {
        "id": "99999999-2222-4333-8444-555555555555",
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

## 4. Consultar Kardex de un Conductor Específico

- **Endpoint:** `GET /api/v1/kardex/drivers/by-driver`
- **Roles permitidos:** `ADMIN`, `BRANCH_ADMIN` (`BRANCH_ADMIN` solo puede consultar conductores de su propia sucursal; de lo contrario recibe `403`).

### Query Parameters

| Parámetro | Tipo | Obligatorio | Descripción |
| --- | --- | --- | --- |
| `driverId` | UUID | Condicional | UUID del conductor (`users.id`). Debes enviar `driverId` o `ciNumber`. |
| `ciNumber` | string | Condicional | Número de CI del conductor. Debes enviar `driverId` o `ciNumber`. |
| `ciComplement` | string | No | Complemento opcional del CI cuando se busca por `ciNumber`. |
| `fromDate` | date / ISO-8601 | No | Fecha inicial inclusive. |
| `toDate` | date / ISO-8601 | No | Fecha final inclusive. |
| `cursor` | string | No | Token cursor Base64URL para paginación. |
| `limit` | number | No | Cantidad por página (`1` a `100`, default `25`). |

### Respuesta `200 OK`

Retorna la ficha del conductor (`driver`), su asignación actual en un móvil activo (`currentAssignment`, o `null` si no está asignado) y su historial de kardex (`data`, incluyendo `previousDocument`/`newDocument` con `signedUrl` para ver fotos históricas de CI) + `pagination`.


---

## 5. Exportar Kardex de Vehículos a PDF (`TAXI-11`)

- **Endpoint:** `GET /api/v1/kardex/vehicles/export/pdf`
- **Roles permitidos:** `ADMIN`, `BRANCH_ADMIN`
- **Respuesta exitosa (`200 OK`):** Archivo PDF binario en formato **A4 Horizontal** (`Content-Type: application/pdf`, `Content-Disposition: attachment; filename="kardex-vehiculos-YYYY-MM-DD.pdf"` o `kardex-vehiculo-<PLACA>-YYYY-MM-DD.pdf`) entregado vía `StreamableFile` y generado en `worker_threads` con `pdfmake`. Incluye el header `X-Export-Row-Count` con la cantidad exacta de filas exportadas.

### Modos de operación

1. **Modo Global (sin `plate`):**
   - Si no se envían `fromDate` ni `toDate`, aplica automáticamente los **últimos 3 meses** (`KARDEX_PDF_MAX_RANGE_DAYS=93`).
   - Rechaza con `400 Bad Request` si el rango de fechas supera `KARDEX_PDF_MAX_RANGE_DAYS`.
   - Soporta filtros `branchId` (solo `ADMIN`), `brandModel`, `reason`, `movementType`, `fromDate`, `toDate`.
2. **Modo Ficha Individual (con `plate`):**
   - Busca el vehículo exacto (placa normalizada sin guiones ni mayúsculas), valida permisos de sucursal y agrega una cabecera con ficha del vehículo + móvil y conductor actual.
   - El rango de fechas es **libre** (si no se envían fechas exporta el historial completo del vehículo).

### Query Parameters

| Parámetro | Tipo | Obligatorio | Descripción |
| --- | --- | --- | --- |
| `branchId` | UUID | Condicional | **Obligatorio** para `ADMIN` en modo global (cada reporte PDF pertenece estrictamente a una sola sucursal). Para `BRANCH_ADMIN` se aplica automáticamente su sucursal. |
| `plate` | string | No | Si se envía, genera ficha individual + kardex de ese vehículo (rango libre). |
| `brandModel` | string | No | Búsqueda parcial por marca o modelo (modo global). |
| `reason` | string | No | Búsqueda parcial por motivo. |
| `movementType` | enum | No | Filtro por tipo de movimiento del kardex de vehículos. |
| `fromDate` | date / ISO-8601 | No | Fecha inicial inclusive. |
| `toDate` | date / ISO-8601 | No | Fecha final inclusive. |

---

## 6. Exportar Kardex de Conductores a PDF (`TAXI-11`)

- **Endpoint:** `GET /api/v1/kardex/drivers/export/pdf`
- **Roles permitidos:** `ADMIN`, `BRANCH_ADMIN`
- **Respuesta exitosa (`200 OK`):** Archivo PDF binario en formato **A4 Horizontal** (`Content-Type: application/pdf`, `Content-Disposition: attachment; filename="kardex-conductores-YYYY-MM-DD.pdf"` o `kardex-conductor-<CI>-YYYY-MM-DD.pdf`) entregado vía `StreamableFile` y generado en `worker_threads` con `pdfmake`. Incluye header `X-Export-Row-Count`.

### Modos de operación

1. **Modo Global / Historial por Móvil (sin `driverId` ni `ciNumber`):**
   - Si no se envían `fromDate` ni `toDate`, aplica automáticamente los **últimos 3 meses** (`KARDEX_PDF_MAX_RANGE_DAYS=93`).
   - Rechaza con `400 Bad Request` si el rango de fechas supera `KARDEX_PDF_MAX_RANGE_DAYS`.
   - Soporta filtros `branchId`, `mobileUnitId`, `mobileNumber`, `movementType`, `search`, `fromDate`, `toDate`.
2. **Modo Ficha Individual (con `driverId` o `ciNumber` + `ciComplement` opcional):**
   - Incluye cabecera con datos del conductor y su asignación actual (móvil y vehículo).
   - El rango de fechas es **libre** (si no se envían fechas exporta el historial completo del conductor).

### Query Parameters

| Parámetro | Tipo | Obligatorio | Descripción |
| --- | --- | --- | --- |
| `branchId` | UUID | Condicional | **Obligatorio** para `ADMIN` en modo global (cada reporte PDF pertenece estrictamente a una sola sucursal). Para `BRANCH_ADMIN` se aplica automáticamente su sucursal. |
| `driverId` | UUID | No | UUID del conductor para modo ficha individual (rango libre). |
| `ciNumber` | string | No | Número de CI para modo ficha individual (alternativa a `driverId`). |
| `ciComplement` | string | No | Complemento opcional del CI junto a `ciNumber`. |
| `mobileUnitId` | UUID | No | Filtro por UUID de móvil. |
| `mobileNumber` | string | No | Filtro exacto por número de móvil (ideal para *Historial por Móvil*). |
| `movementType` | enum | No | Filtro por tipo de movimiento del kardex de conductores. |
| `search` | string | No | Búsqueda general por nombre, CI o número de móvil (modo global). |
| `fromDate` | date / ISO-8601 | No | Fecha inicial inclusive. |
| `toDate` | date / ISO-8601 | No | Fecha final inclusive. |

### Reglas de protección y rendimiento (ambos PDF)

- **Sin reportes truncados (`KARDEX_PDF_MAX_ROWS=5000`):** se consulta con `LIMIT maxRows + 1`; si la consulta supera el tope, responde `400 Bad Request` en español antes de renderizar el PDF.
- **Sin descargas ni firmas de Storage:** los registros de fotos/documentos se muestran en texto indicando archivo histórico sin consultar Supabase Storage.
- **Ejecución fuera del Event Loop (`KARDEX_PDF_MAX_CONCURRENCY=2`):** `pdfmake` corre dentro de `worker_threads` con semáforo de concurrencia para no bloquear otras peticiones del API.
- **Integración en Frontend:** solicitar con `responseType: 'blob'` enviando `Authorization: Bearer <token>` y descargar con `URL.createObjectURL(blob)` (no se utiliza Base64).
