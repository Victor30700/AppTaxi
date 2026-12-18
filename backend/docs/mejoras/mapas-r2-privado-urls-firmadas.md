# Mejora Futura: Bucket R2 Privado con URLs Firmadas Temporales y Assets de Mapa Propios

## Contexto Actual
Actualmente el mapa vectorial de Bolivia (`bolivia_region.pmtiles`, ~930 MB, `maxZoom: 15`) está alojado en **Cloudflare R2** de forma pública en `https://maps.avigenixapp.com/bolivia_region.pmtiles`, y el backend entrega esa URL únicamente a usuarios autenticados mediante `GET /api/v1/system-settings/map` (sin exponerla en el endpoint público `/system-settings`).

Además, `map_glyphs_url` y `map_sprites_url` se devuelven en `null` por ahora, mientras el frontend web (Vite) sigue utilizando las fuentes y sprites configurados actualmente.

---

## Mejora 1: Pasar el Bucket R2 a Privado y Generar URLs Firmadas de Corta Duración

### Objetivo
Evitar que un usuario autenticado pueda copiar la URL del `.pmtiles` desde DevTools y reutilizarla indefinidamente desde otra aplicación o sitio externo consumiendo operaciones de lectura de Cloudflare R2.

### Cambios en Cloudflare R2
1. Desactivar el acceso público directo al bucket que contiene `bolivia_region.pmtiles`.
2. Crear un **R2 API Token** con permiso mínimo de solo lectura (`Object Read`) acotado únicamente a ese bucket.
3. Configurar **CORS estricto** en el bucket R2 permitiendo solo los orígenes web autorizados (ej. `https://admin.tudominio.com`, `http://localhost:5173` en desarrollo) y el método `GET`/`HEAD` con header `Range`.
4. *(Opcional en dominio propio de Cloudflare)* Activar **Rate Limiting** en Cloudflare WAF para frenar descargas masivas o scrapers por IP.

### Variables de Entorno a Añadir en `backend/.env`
```env
R2_ENDPOINT=https://<ACCOUNT_ID>.r2.cloudflarestorage.com
R2_ACCESS_KEY_ID=<access-key-id>
R2_SECRET_ACCESS_KEY=<secret-access-key>
R2_BUCKET_NAME=apptaxi-maps
R2_SIGNED_URL_TTL_SECONDS=7200
```

### Cambios en el Backend (`@taxiapp/backend`)
1. Instalar el SDK S3 oficial (compatible 100% con Cloudflare R2):
   ```bash
   npm --workspace=@taxiapp/backend install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
   ```
2. Crear un puerto `MapTileSignerPort` y su adaptador `R2MapTileSignerAdapter`:
   - Si `map_pmtiles_url` en `taxiapp.system_settings` almacena una **clave de objeto** (ej. `bolivia_region.pmtiles`) en lugar de una URL pública, firmar localmente (HMAC-SHA256 en memoria, ~1 ms, **0 peticiones de red a Cloudflare**) un `GetObjectCommand` con `expiresIn: R2_SIGNED_URL_TTL_SECONDS` (ej. 1–2 horas).
   - Las peticiones HTTP parciales (`Range: bytes=...`) del cliente funcionan nativamente contra la Presigned URL sin pasar bytes por el VPS.
   - **Caché de la URL firmada en RAM:** si la Presigned URL dura 2 horas (`7200 s`), el backend puede cachear en memoria la misma URL firmada durante 1 hora (`3600 s`) y entregarla a todos los usuarios autenticados (garantizando al menos 1 hora restante de validez), evitando recalcular firmas y sin viajar a la BD.
3. Extender la respuesta de `GET /api/v1/system-settings/map` para incluir `expiresAt` (timestamp ISO):
   ```json
   {
     "pmtilesUrl": "https://<account>.r2.cloudflarestorage.com/apptaxi-maps/bolivia_region.pmtiles?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Expires=7200&X-Amz-Signature=...",
     "glyphsUrl": null,
     "spritesUrl": null,
     "maxZoom": 15,
     "expiresAt": "2026-12-18T14:00:00.000Z",
     "updatedAt": "2026-12-18T12:00:00.000Z"
   }
   ```
4. En el frontend, si la sesión permanece abierta más allá de `expiresAt` (o si una petición de tesela devuelve `403 Forbidden`), refrescar la URL llamando nuevamente a `GET /api/v1/system-settings/map`.

---

## Mejora 2: Añadir los 2 Assets Faltantes (`fonts/` y `sprites/`) a R2

Para alcanzar **100% de independencia** de servidores de terceros en el mapa vectorial (sin depender de fuentes/sprites externos), falta subir dos carpetas estáticas livianas (~2 MB en total) desde el repositorio oficial `protomaps/basemaps-assets`:

1. **`fonts/` (Glyphs `.pbf`):** necesarios para que MapLibre GL JS dibuje nombres de calles, avenidas y barrios.
   - Ruta esperada: `https://maps.avigenixapp.com/fonts/{fontstack}/{range}.pbf`
2. **`sprites/` (Íconos `.json` y `.png`):** íconos pequeños del mapa (hospitales, plazas, escudos de rutas) para los temas claro y oscuro.
   - Ruta esperada: `https://maps.avigenixapp.com/sprites/v4/light` (y variante `dark` según el tema).

### Nota Técnica sobre Privacidad de `fonts/` y `sprites/`
- Una **Presigned URL de S3/R2** firma **un único objeto** (perfecto para `bolivia_region.pmtiles`), pero **no sirve** para una plantilla dinámica como `fonts/{fontstack}/{range}.pbf` que pide múltiples archivos `.pbf`.
- **Estrategia recomendada:**
  - Mantener **`bolivia_region.pmtiles`** en el bucket **privado** con Presigned URL temporal (es el archivo pesado y valioso).
  - Servir **`fonts/` y `sprites/`** desde un bucket/prefijo público en R2 con CORS estricto a tu dominio (son fuentes open-source ~2 MB sin valor comercial), o como archivos estáticos en tu propio servidor web.
  - *(Alternativa 100% privada)*: colocar un **Cloudflare Worker** delante del bucket privado validando un token corto firmado por el backend (tener en cuenta el límite de 100,000 peticiones/día del plan gratuito de Workers vs. 10 millones/mes de R2 directo).

### Activación sin Redeploy (vía CLI interna)
Una vez subidos `fonts/` y `sprites/` a R2, se registran en BD sin modificar código del backend:
```bash
npm --workspace=@taxiapp/backend run cli:system -- set-map \
  --glyphs=https://maps.avigenixapp.com/fonts/{fontstack}/{range}.pbf \
  --sprites=https://maps.avigenixapp.com/sprites/v4/light
```
