# AppTaxi — Herramientas Internas de Consola (`tools/`)

Herramientas operativas de una sola ejecución para administrar configuración de infraestructura directamente en PostgreSQL (sin exponer endpoints HTTP de escritura y sin instalar dependencias globales).

> **Requisitos:** solo haber ejecutado `npm install` en la raíz del repositorio y tener `DATABASE_URL` (y opcionalmente `DB_SCHEMA`) en `backend/.env`.

---

## `system-settings.cli.ts` — Gestión de Mapas PMTiles (Cloudflare R2)

Permite consultar y actualizar `map_pmtiles_url`, `map_glyphs_url`, `map_sprites_url` y `map_max_zoom` en `taxiapp.system_settings`.

```bash
# Ver ayuda
npm run cli:system -- --help

# Ver configuración vigente en BD (branding + mapa)
npm run cli:system -- show

# Actualizar URLs del mapa y maxZoom
npm run cli:system -- set-map \
  --pmtiles=https://maps.example.com/region.pmtiles \
  --glyphs=https://maps.example.com/fonts/{fontstack}/{range}.pbf \
  --sprites=https://maps.example.com/sprites/v4/light \
  --max-zoom=15

# Limpiar glyphs o sprites (volver a NULL)
npm run cli:system -- set-map --clear-glyphs --clear-sprites
```
