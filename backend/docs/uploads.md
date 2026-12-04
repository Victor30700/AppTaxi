# Módulo: Uploads (Storage y Optimización Automática)

Base URL: `/api/v1/uploads`

Sube imágenes a **Supabase Storage** (`image/jpeg`, `image/png` o `image/webp`, máximo **5 MB** de entrada).  
Todas las imágenes se optimizan automáticamente en el servidor con **Sharp** antes de subirlas: se corrige la orientación EXIF, se eliminan metadatos (GPS/cámara) y se convierten a **WebP** con perfiles según uso:
- **Avatar:** máx. `512×512`, WebP calidad `80`.
- **Fotos generales de vehículo:** máx. `1280×1280`, WebP calidad `80`.
- **CI (`ci-front`/`ci-back`) y placa (`PLATE`):** máx. `1600×1600`, WebP calidad `88` sin submuestreo agresivo para preservar nitidez para el futuro worker OCR.

**Reemplazo sin basura en Storage:** cada subida genera un nombre único (`<timestamp>-<hash>.webp`) para evitar caché vieja en CDN/navegadores; una vez persistida la nueva URL/ruta en PostgreSQL, el servidor elimina automáticamente el archivo anterior del bucket (y si falla el guardado en BD, limpia el archivo recién subido).

---

## 1. Subir foto de perfil

- **Método y ruta:** `POST /api/v1/uploads/profile-avatar`
- **Quién puede usarlo:**
  - Cualquier usuario autenticado (`ADMIN`, `BRANCH_ADMIN`, `DRIVER`, `PASSENGER`) para su propia foto **omitiendo `targetUserId`** (usa automáticamente el usuario del token).
  - `ADMIN` para cualquier `targetUserId`.
  - `BRANCH_ADMIN` para `DRIVER` de su propia sucursal vía `targetUserId`.
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: multipart/form-data`
- **Query Params (opcional):**
  - `targetUserId` (`uuid`): usuario destino al que se asignará la foto (omitir para subir la foto propia).

### Body (`multipart/form-data`)
- `file` (archivo binario, requerido): imagen `JPEG`, `PNG` o `WEBP` (<= 5 MB).

### Respuesta (`201 Created`)
```json
{
  "avatarUrl": "https://<project>.supabase.co/storage/v1/object/public/avatars/users/<userId>/avatar-<timestamp>.webp"
}
```
*(Optimiza a WebP <= 512px, guarda en el bucket público `avatars`, actualiza `taxiapp.users.avatar_url` y elimina del bucket el avatar anterior si existía.)*

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | `targetUserId` no es UUID, falta el campo `file`, formato no permitido o imagen dañada. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN_SCOPE` | Intento de cambiar el avatar de un usuario fuera de su alcance. |
| `404` | `NOT_FOUND` | Usuario objetivo no encontrado. |
| `413` | `PAYLOAD_TOO_LARGE` | El archivo excede el tamaño máximo permitido de 5 MB. |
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
  "path": "branches/<branchId>/drivers/<driverId>/ci-front-<timestamp>.webp",
  "signedUrl": "https://<project>.supabase.co/storage/v1/object/sign/driver-documents/..."
}
```
*(Optimiza a WebP alta nitidez para OCR, guarda en el bucket privado `driver-documents`, persiste la ruta en `ci_front_path` o `ci_back_path`, elimina del bucket el archivo anterior de ese lado si existía y devuelve una Signed URL válida por 300 segundos.)*

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | `driverId` no es UUID, `side` distinto a `ci-front`/`ci-back`, falta `file`, formato no permitido o imagen dañada. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Rol no autorizado o fuera del alcance del conductor/sucursal. |
| `404` | `NOT_FOUND` | Conductor no encontrado. |
| `413` | `PAYLOAD_TOO_LARGE` | El archivo excede el tamaño máximo permitido de 5 MB. |
| `500` | `INTERNAL_SERVER_ERROR` | Error subiendo archivo a Supabase Storage o error interno. |

---

## 3. Subir foto etiquetada de vehículo

- **Método y ruta:** `POST /api/v1/uploads/vehicle-photo/:vehicleId/:tag`
- **Quién puede usarlo:**
  - `ADMIN` (cualquier vehículo).
  - `BRANCH_ADMIN` (vehículos de su sucursal).
  - `DRIVER` (únicamente el vehículo asignado a su **móvil activo** en `mobile_units`).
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
    - `PLATE` — **Foto enfocada de la placa** (optimizada con perfil alta nitidez para el futuro worker OCR).

### Body (`multipart/form-data`)
- `file` (archivo binario, requerido): imagen `JPEG`, `PNG` o `WEBP` (<= 5 MB).

### Respuesta (`201 Created`)
```json
{
  "tag": "PLATE",
  "photoUrl": "https://<project>.supabase.co/storage/v1/object/public/vehicles/branches/<branchId>/vehicles/<vehicleId>/plate-<timestamp>.webp"
}
```
*(Optimiza a WebP, guarda en el bucket público `vehicles`, hace upsert en `taxiapp.vehicle_photos (vehicle_id, tag)` y elimina del bucket la foto anterior de ese mismo `tag` si existía. La foto de portada `taxiapp.vehicles.photo_url` prioriza siempre `FRONT` por defecto; si aún no existe `FRONT`, usa temporalmente la primera foto subida y la mantiene sincronizada al reemplazarla hasta que se suba `FRONT`.)*

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | `vehicleId` no es UUID, `tag` inválido, falta `file`, formato no permitido o imagen dañada. |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` / `FORBIDDEN_SCOPE` | Rol no autorizado, vehículo fuera de su sucursal o `DRIVER` intentando subir foto a un vehículo que no corresponde a su móvil activo. |
| `404` | `NOT_FOUND` | Vehículo no encontrado. |
| `413` | `PAYLOAD_TOO_LARGE` | El archivo excede el tamaño máximo permitido de 5 MB. |
| `500` | `INTERNAL_SERVER_ERROR` | Error subiendo archivo a Supabase Storage o error interno. |
