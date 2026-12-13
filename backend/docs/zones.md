# Módulo de Zonas / Polígonos (`/api/v1/zones`)

Gestión de áreas geográficas (barrios/zonas) por sucursal respaldada por **PostGIS** (`taxiapp.zones` con índice espacial `GIST` en SRID `4326`).

## Configuración (`.env`)

| Variable | Default | Comportamiento |
| --- | --- | --- |
| `ZONES_AUTO_CLIP` | `true` | Si es `true`, al crear o editar una zona que se solapa con zonas activas de la misma sucursal, PostGIS recorta automáticamente el nuevo polígono **al ras** del borde existente (`ST_Difference`) y devuelve `wasClipped: true` + `clippedAgainst`. Si es `false`, rechaza cualquier solapamiento con `400 Bad Request`. |

## Reglas de Geometría y Negocio

- Cada zona pertenece a una sucursal (`branchId`) y tiene un `name` único por sucursal (insensible a mayúsculas y espacios).
- Los polígonos se reciben y devuelven como array ordenado de puntos `{ lat, lng }` (**mínimo 3 puntos distintos**). El backend cierra el anillo automáticamente si el último punto no coincide con el primero.
- Se rechazan con `400 Bad Request`:
  - Polígonos inválidos geométricamente (bordes que se cruzan entre sí).
  - Puntos colineales o con área menor a `1 m²`.
  - Polígonos que quedan 100% cubiertos por otras zonas activas.
  - Polígonos que al recortarse al ras se dividen en 2 o más fragmentos desconectados o envuelven por completo a otro barrio dejando un hueco interior.
- `DELETE /api/v1/zones/:id` realiza **eliminación definitiva** (hard delete).

---

## 1. Listar Zonas de una Sucursal

- **Endpoint:** `GET /api/v1/zones`
- **Roles:** `ADMIN`, `BRANCH_ADMIN` (`BRANCH_ADMIN` se restringe automáticamente a su sucursal).
- **Query Params (opcionales):**
  - `branchId` (UUID, solo `ADMIN`).
  - `search` (string, búsqueda parcial por nombre).
  - `isActive` (`true` | `false`).
- **Respuesta `200 OK`:** `ZoneView[]` (sin paginado corto para poder renderizar todo el mapa de la ciudad de una vez).

```json
[
  {
    "id": "c7b8e111-1111-4222-8333-444455556666",
    "branchId": "5a00a465-9709-47d7-926b-a3fa47e92b80",
    "name": "LOS CHAPACOS",
    "color": "#3B82F6",
    "isActive": true,
    "coordinates": [
      { "lat": -21.5312, "lng": -64.731 },
      { "lat": -21.5325, "lng": -64.725 },
      { "lat": -21.537, "lng": -64.728 },
      { "lat": -21.5355, "lng": -64.7335 }
    ],
    "center": { "lat": -21.5341, "lng": -64.7294 },
    "areaSqm": 284120.45,
    "createdAt": "2026-12-11T14:50:00.000Z",
    "updatedAt": "2026-12-11T14:50:00.000Z"
  }
]
```

---

## 2. Obtener Detalle de una Zona

- **Endpoint:** `GET /api/v1/zones/:id`
- **Roles:** `ADMIN`, `BRANCH_ADMIN` (solo su sucursal).
- **Respuesta `200 OK`:** `ZoneView`.
- **Errores:** `400` (UUID inválido), `401`, `403`, `404`.

---

## 3. Crear Zona

- **Endpoint:** `POST /api/v1/zones`
- **Roles:** `ADMIN`, `BRANCH_ADMIN`.
- **Body:**

```json
{
  "branchId": "5a00a465-9709-47d7-926b-a3fa47e92b80",
  "name": "15 DE JUNIO",
  "color": "#F59E0B",
  "isActive": true,
  "coordinates": [
    { "lat": -21.532, "lng": -64.727 },
    { "lat": -21.532, "lng": -64.720 },
    { "lat": -21.537, "lng": -64.720 },
    { "lat": -21.537, "lng": -64.727 }
  ]
}
```

- **Respuesta `201 Created`:** `ZoneView` + `wasClipped` (`boolean`) + `clippedAgainst` (`string[]`).
- **Errores:** `400` (geometría inválida, solapamiento con `ZONES_AUTO_CLIP=false`, área cubierta o fragmentada), `401`, `403`, `404` (sucursal no encontrada), `409` (nombre duplicado en la sucursal).

---

## 4. Editar Zona

- **Endpoint:** `PATCH /api/v1/zones/:id`
- **Roles:** `ADMIN`, `BRANCH_ADMIN`.
- **Body (todos los campos opcionales):** `name`, `color`, `isActive`, `coordinates`.
- **Respuesta `200 OK`:** `ZoneView` + `wasClipped` (`boolean`) + `clippedAgainst` (`string[]`).
- **Errores:** `400`, `401`, `403`, `404`, `409`.

---

## 5. Eliminar Zona (Definitivo)

- **Endpoint:** `DELETE /api/v1/zones/:id`
- **Roles:** `ADMIN`, `BRANCH_ADMIN`.
- **Respuesta `200 OK`:** `{ "deleted": true, "id": "..." }`.
- **Errores:** `400`, `401`, `403`, `404`.

---

## 6. Consultar Zona por Punto GPS (Lookup)

- **Endpoint:** `GET /api/v1/zones/lookup`
- **Roles:** `ADMIN`, `BRANCH_ADMIN`, `DRIVER`, `PASSENGER`.
- **Query Params:**
  - `lat` (**obligatorio**, `-90..90`)
  - `lng` (**obligatorio**, `-180..180`)
  - `branchId` (opcional para `ADMIN`/`PASSENGER`; automático para `BRANCH_ADMIN`/`DRIVER`).
- **Respuesta `200 OK`:** `{ "zone": ZoneView | null }` (`null` si el punto está fuera de cobertura).
