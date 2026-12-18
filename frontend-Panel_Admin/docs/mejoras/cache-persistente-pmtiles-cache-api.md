# Mejora Futura: Caché Persistente de Fragmentos PMTiles con Cache API

> **Estado:** Propuesta / Backlog (no implementada todavía).  
> **Módulo afectado:** Zonas (`src/features/zones/lib/pmtiles-style.ts` y `ZonesMapLibreCanvas.tsx`).  
> **Dependencia:** `pmtiles` + `maplibre-gl` + `GET /api/v1/system-settings/map`.

---

## 1. Contexto y Problema

Actualmente, el mapa vectorial (`Vectorial`) consume `bolivia_region.pmtiles` alojado en **Cloudflare R2** junto con `fonts/` y `sprites/v4/`:

- **`fonts/` y `sprites/v4/`** pesan pocos KB por archivo, por lo que **entran en el límite de 512 MB del Edge Cache gratuito de Cloudflare** y se cachean con `cf-cache-status: HIT` sin consumir lecturas de R2.
- **`bolivia_region.pmtiles`** pesa ~900 MB, lo cual supera el límite de 512 MB del Edge Cache en el plan Free de Cloudflare. Aunque en R2 el tráfico de salida (*egress*) es $0 y existen **10 millones de operaciones de lectura (Class B) gratis al mes**, cada recarga de página (`F5`) o nueva sesión puede volver a solicitar rangos `Range` (`206 Partial Content`) a R2 si el navegador no conserva los rangos en su caché HTTP de disco.

---

## 2. Cuándo vale la pena implementar esta mejora

Implementar solo si ocurre alguno de estos escenarios:
- El consumo mensual de lecturas Class B en R2 empieza a acercarse al límite gratuito (10M/mes) por alto volumen de usuarios concurrentes.
- Se requiere carga instantánea (*offline-first* / conexiones lentas) al recargar la página o abrir el panel en sesiones consecutivas.

---

## 3. Solución Propuesta (Cache API del Navegador)

La librería `pmtiles` permite registrar una instancia `PMTiles(customSource)` en `Protocol.add(...)` implementando la interfaz `Source` (`getKey()` y `getBytes(offset, length, signal, etag)`).

### Flujo de lectura
1. MapLibre GL solicita un rango de bytes (`offset`, `length`) al protocolo `pmtiles://`.
2. El adaptador `CachedPmtilesSource` construye una clave determinística por rango (ej. `${pmtilesUrl}?offset=${offset}&length=${length}`) y consulta `window.caches.open(cacheName)`.
3. **Cache HIT:** devuelve el `ArrayBuffer` desde disco local en milisegundos (**0 peticiones a R2**).
4. **Cache MISS:** realiza la lectura normal vía `FetchSource` hacia Cloudflare R2, guarda una copia en `window.caches` (respetando un tope máximo de entradas para controlar el espacio en disco) y devuelve los bytes a MapLibre.

### Estrategia de invalidación automática (refresco de mapa)
Para evitar servir tiles obsoletos cuando se actualice el mapa de Bolivia en R2:
- Nombrar el bucket local de `Cache API` combinando `pmtilesUrl` y `updatedAt` (ambos provistos por `GET /api/v1/system-settings/map`):
  ```ts
  const cacheName = `apptaxi-pmtiles:${config.pmtilesUrl}:${config.updatedAt}`;
  ```
- Al inicializar `CachedPmtilesSource`, recorrer `await caches.keys()` y eliminar cualquier caché con prefijo `apptaxi-pmtiles:` cuyo nombre no coincida con `cacheName`.
- **Resultado:**
  - Si se sube una nueva versión (`bolivia_region_v2.pmtiles`) o se sobrescribe el archivo y se ejecuta `cli:system -- set-map`, cambia `pmtilesUrl` o `updatedAt` y el navegador descarta el caché anterior automáticamente.

### Convivencia con el caché de 5 minutos de TanStack Query
Ambos cachés se complementan:
- **TanStack Query (`staleTime: 5 min`):** cachea únicamente el JSON ligero de `GET /api/v1/system-settings/map` para no consultar al backend en cada navegación y detectar cambios en `pmtilesUrl` / `updatedAt`.
- **`Cache API` (persistente):** cachea los fragmentos binarios del `.pmtiles` en disco del navegador para evitar lecturas repetidas a Cloudflare R2.

---

## 4. Consideraciones Técnicas

- Verificar disponibilidad de `typeof caches !== 'undefined'` (en contextos no seguros o navegadores restringidos debe degradar limpiamente a `FetchSource` estándar).
- Aplicar un límite de entradas o cuota (ej. máximo 400–600 fragmentos por origen) y capturar `QuotaExceededError` sin romper la carga del mapa.
- Opcionalmente, complementar con `prefetchQuery` de `SYSTEM_MAP_QUERY_KEY` en `AdminShell.tsx` para que la configuración del mapa esté lista antes de entrar a `/zones`.
