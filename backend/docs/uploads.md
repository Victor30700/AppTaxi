# Módulo: Uploads (Storage)

Base URL: `/api/v1/uploads`

Sube imágenes a **Supabase Storage** (`image/jpeg`, `image/png` o `image/webp`, máximo **5 MB**).

---

## 1. Subir foto de perfil

- **Método y ruta:** `POST /api/v1/uploads/profile-avatar`
- **Quién puede usarlo:**
  - Cualquier usuario autenticado (`ADMIN`, `BRANCH_ADMIN`, `DRIVER`, `PASSENGER`) para su propia foto (omitiendo `targetUserId`).
  - `ADMIN` para cualquier `targetUserId`.
  - `BRANCH_ADMIN` para `DRIVER` de su propia sucursal vía `targetUserId`.
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: multipart/form-data`
- **Query Params (opcional):**
  - `targetUserId` (`uuid`): usuario destino al que se asignará la foto.

### Body (`multipart/form-data`)
- `file` (archivo binario, requerido): imagen `JPEG`, `PNG` o `WEBP` (<= 5 MB).

### Respuesta (`201 Created`)
```json
{
  "avatarUrl": "https://<project>.supabase.co/storage/v1/object/public/avatars/users/<userId>/avatar-<timestamp>.png"
}
```
*(Guarda el archivo en el bucket público `avatars` y actualiza `taxiapp.users.avatar_url`.)*

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Falta el campo `file`, formato distinto a JPEG/PNG/WEBP o tamaño mayor a 5 MB. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN_SCOPE` | Intento de cambiar el avatar de un usuario fuera de su alcance. |
| `404` | `NOT_FOUND` | Usuario objetivo no encontrado. |
| `500` | `INTERNAL_SERVER_ERROR` | Error subiendo archivo a Supabase Storage o error interno. |

---

## 2. Subir foto de CI de conductor (anverso o reverso)

- **Método y ruta:** `POST /api/v1/uploads/driver-ci/:driverId/:side`
- **Quién puede usarlo:** `ADMIN` (cualquier conductor), `BRANCH_ADMIN` (conductores de su sucursal) y `DRIVER` (únicamente su propio `:driverId`). Bloqueado para `PASSENGER`.
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: multipart/form-data`
- **Path Params:**
  - `driverId` (`uuid`, requerido).
  - `side` (`"ci-front" | "ci-back"`, requerido).

### Body (`multipart/form-data`)
- `file` (archivo binario, requerido): imagen `JPEG`, `PNG` o `WEBP` (<= 5 MB).

### Respuesta (`201 Created`)
```json
{
  "path": "branches/<branchId>/drivers/<driverId>/ci-front-<timestamp>.png",
  "signedUrl": "https://<project>.supabase.co/storage/v1/object/sign/driver-documents/..."
}
```
*(Guarda el archivo en el bucket privado `driver-documents`, persiste la ruta en `ci_front_path` o `ci_back_path` y devuelve una Signed URL válida por 300 segundos.)*

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | `driverId` no es UUID, `side` distinto a `ci-front`/`ci-back`, falta `file`, formato no permitido o peso > 5 MB. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Rol no autorizado o fuera del alcance del conductor/sucursal. |
| `404` | `NOT_FOUND` | Conductor no encontrado. |
| `500` | `INTERNAL_SERVER_ERROR` | Error subiendo archivo a Supabase Storage o error interno. |

---

## 3. Subir foto etiquetada de vehículo

- **Método y ruta:** `POST /api/v1/uploads/vehicle-photo/:vehicleId/:tag`
- **Quién puede usarlo:** `ADMIN` (cualquier vehículo) y `BRANCH_ADMIN` (vehículos de su sucursal).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: multipart/form-data`
- **Path Params:**
  - `vehicleId` (`uuid`, requerido).
  - `tag` (requerido): ángulo/tipo estandarizado de la foto:
    - `FRONT` — Foto frontal (se guarda además como portada `vehicles.photo_url`).
    - `BACK` — Foto trasera.
    - `SIDE_LEFT` — Costado izquierdo.
    - `SIDE_RIGHT` — Costado derecho.
    - `INTERIOR` — Interior / asientos.
    - `PLATE` — **Foto enfocada de la placa** (la que procesará el worker OCR futuro).

### Body (`multipart/form-data`)
- `file` (archivo binario, requerido): imagen `JPEG`, `PNG` o `WEBP` (<= 5 MB).

### Respuesta (`201 Created`)
```json
{
  "tag": "PLATE",
  "photoUrl": "https://<project>.supabase.co/storage/v1/object/public/vehicles/branches/<branchId>/vehicles/<vehicleId>/plate-<timestamp>.png"
}
```
*(Guarda en el bucket público `vehicles`, hace upsert en `taxiapp.vehicle_photos (vehicle_id, tag)` y si `tag = FRONT` o no había portada actualiza `taxiapp.vehicles.photo_url`.)*

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | `vehicleId` no es UUID, `tag` inválido, falta `file`, formato no permitido o peso > 5 MB. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Rol no autorizado o vehículo fuera de su sucursal. |
| `404` | `NOT_FOUND` | Vehículo no encontrado. |
| `500` | `INTERNAL_SERVER_ERROR` | Error subiendo archivo a Supabase Storage o error interno. |
