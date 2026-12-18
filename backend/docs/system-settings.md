# Configuración del Sistema (`system-settings`)

Módulo global (tabla singleton `taxiapp.system_settings`, migración `016_system_settings.sql`) que centraliza:
- **Branding institucional:** nombre de la aplicación/sindicato, logotipo PNG optimizado y datos de soporte. Editable desde el Panel Admin por `ADMIN`.
- **Configuración de mapas PMTiles:** URL del archivo `.pmtiles` en Cloudflare R2 y nivel máximo de zoom. **Solo lectura vía API autenticada (JWT)** y **editable únicamente desde la CLI interna del servidor** para evitar cambios accidentales desde la interfaz.

---

## Endpoints

### 1. Obtener Branding Público
`GET /api/v1/system-settings`

- **Autenticación:** Público (`@Public()`, no requiere JWT). Pensado para cargar nombre y logo antes del login y en el Panel Admin.
- **Seguridad:** Por diseño **NO devuelve la URL del mapa** ni datos de infraestructura.
- **Caché:** `Cache-Control: public, max-age=60` (más caché en memoria de **10 minutos fijos** en el backend — expira sí o sí a los 10 minutos sin importar cuántas peticiones lleguen — y se invalida al instante al guardar cambios desde el panel).

**Respuesta `200 OK`:**
```json
{
  "branding": {
    "appName": "AppTaxi",
    "logoUrl": "https://<project>.supabase.co/storage/v1/object/public/avatars/system/logo-1734520000-a1b2c3d4.png",
    "supportPhone": "+59170012345",
    "supportPhoneCountryCode": "+591",
    "supportPhoneNumber": "70012345",
    "supportEmail": "soporte@radiomovil.bo"
  },
  "updatedAt": "2026-12-18T12:30:00.000Z"
}
```

---

### 2. Obtener Configuración del Mapa (PMTiles)
`GET /api/v1/system-settings/map`

- **Autenticación:** Requiere JWT válido (`Authorization: Bearer <token>`), disponible para cualquier usuario autenticado.
- **Query param opcional:** `?refresh=true`
  - Uso pensado para **autorecuperación en el frontend**: si al cargar el `.pmtiles` el navegador recibe un error `404` o `403` (por ejemplo, si el archivo en R2 cambió de `v1` a `v2` dentro de la ventana de caché de 10 minutos), el frontend debe reintentar **1 vez** llamando a `GET /api/v1/system-settings/map?refresh=true` para obtener la URL actualizada desde la BD y recargar el mapa.
  - **Protección anti-abuso (cooldown global):** el backend aplica un cooldown de **30 segundos** entre lecturas forzadas a PostgreSQL. Si llegan múltiples `?refresh=true` en menos de 30 segundos, solo el primero consulta la BD y los demás reciben el caché recién actualizado.
- **Caché:**
  - En petición normal: `Cache-Control: private, max-age=300` (5 min en cliente) + caché en RAM del servidor por **10 minutos fijos** (vence sí o sí a los 10 minutos sin importar la cantidad de peticiones).
  - Con `?refresh=true`: `Cache-Control: no-store`.

**Respuesta `200 OK`:**
```json
{
  "pmtilesUrl": "https://maps.avigenixapp.com/bolivia_region.pmtiles",
  "glyphsUrl": "https://maps.avigenixapp.com/fonts/{fontstack}/{range}.pbf",
  "spritesUrl": "https://maps.avigenixapp.com/sprites/v4/light",
  "maxZoom": 15,
  "updatedAt": "2026-12-18T19:08:00.000Z"
}
```

> **Nota sobre `spritesUrl`:** el backend entrega la variante base (`.../sprites/v4/light`) y el frontend web (Vite) cambia el sufijo `light` por `dark` cuando el usuario activa el modo oscuro. Para el plan futuro de R2 privado con URLs firmadas, ver [mejoras/mapas-r2-privado-urls-firmadas.md](mejoras/mapas-r2-privado-urls-firmadas.md).

---

### 3. Actualizar Branding del Sistema
`PATCH /api/v1/system-settings`

- **Autenticación y rol:** Solo `ADMIN` (administrador global).
- **Alcance:** Solo permite editar `appName`, `supportPhone` y `supportEmail`. Cualquier intento de enviar campos de mapa es rechazado por `ValidationPipe` (`forbidNonWhitelisted: true`).
- **Impacto automático:**
  - **Reportes PDF de Kardex** (Vehículos y Conductores): muestran el nuevo `appName` en cabecera y pie de página.
  - **Correos transaccionales (Brevo):** usan el nuevo `appName` como remitente y título del correo.

**Body (`application/json`):**
```json
{
  "appName": "Radio Móvil 15 de Abril",
  "supportPhoneCountryCode": "+591",
  "supportPhone": "70012345",
  "supportEmail": "soporte@15deabril.bo"
}
```
*(Se valida con `PhoneNumber` igual que conductores/usuarios y se guarda en formato E.164 `+59170012345`. Enviar `null` o `""` en `supportPhone` o `supportEmail` limpia el campo).*

**Errores comunes:**
- `400 Bad Request`: cuerpo vacío o formato inválido (ej. `supportEmail` no es correo válido).
- `403 Forbidden`: usuario con rol distinto de `ADMIN`.

---

### 4. Subir Logotipo del Sistema
`POST /api/v1/uploads/system-logo`

- **Autenticación y rol:** Solo `ADMIN`.
- **Content-Type:** `multipart/form-data` con campo `file` (JPG, PNG, WEBP o SVG, máximo 5 MB).
- **Procesamiento:** Sharp optimiza la imagen (y rasteriza SVG a 300 DPI eliminando cualquier código XML/XSS) a **PNG** (máx. 512×512 px, conservando transparencia) para compatibilidad directa tanto en el Panel Admin como en `pdfmake` (reportes PDF de Kardex). Reemplaza y elimina el logotipo anterior de Supabase Storage.

**Respuesta `201 Created`:**
```json
{
  "logoUrl": "https://<project>.supabase.co/storage/v1/object/public/avatars/system/logo-1734520000-a1b2c3d4.png",
  "branding": {
    "appName": "Radio Móvil 15 de Abril",
    "logoUrl": "https://<project>.supabase.co/storage/v1/object/public/avatars/system/logo-1734520000-a1b2c3d4.png",
    "supportPhone": "+591 70012345",
    "supportEmail": "soporte@15deabril.bo"
  },
  "updatedAt": "2026-12-18T12:35:00.000Z"
}
```

---

## CLI Interna del Servidor (Gestión de Mapas)

La configuración de mapas en `taxiapp.system_settings` se administra únicamente desde consola (sin endpoint HTTP de escritura):

```bash
# Ver configuración vigente (branding + mapa)
npm --workspace=@taxiapp/backend run cli:system -- show

# Actualizar URL del .pmtiles y maxZoom
npm --workspace=@taxiapp/backend run cli:system -- set-map \
  --pmtiles=https://maps.avigenixapp.com/bolivia_region.pmtiles \
  --max-zoom=15

# Registrar glyphs y sprites cuando se suban a R2
npm --workspace=@taxiapp/backend run cli:system -- set-map \
  --glyphs=https://maps.avigenixapp.com/fonts/{fontstack}/{range}.pbf \
  --sprites=https://maps.avigenixapp.com/sprites/v4/light

# Limpiar glyphs o sprites (volver a null)
npm --workspace=@taxiapp/backend run cli:system -- set-map --clear-glyphs --clear-sprites
```

El caché en memoria del backend tiene un **TTL fijo de 10 minutos** (expira sí o sí al cumplirse los 10 minutos, sin importar cuántas peticiones lleguen). Además, si un cliente detecta error cargando el mapa puede forzar refresco inmediato con `GET /api/v1/system-settings/map?refresh=true` (con cooldown global de 30 s).
