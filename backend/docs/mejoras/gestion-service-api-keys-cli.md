# Mejora Futura: Gestión Interna de Service API Keys vía CLI (Sin Endpoints HTTP)

> **Módulo:** Backend (`@taxiapp/backend`) y servicios internos (`ocr-worker` y futuros workers/microservicios)  
> **Prioridad:** Media (hardening de seguridad pre-producción / escalado)

---

## 1. Contexto y Motivación

Actualmente, la comunicación entre el worker efímero OCR (`ocr-worker`) y los 4 endpoints internos del backend (`/api/v1/internal/verifications/*`) se autentica mediante una única clave estática compartida en variables de entorno (`OCR_WORKER_API_KEY` / `WORKER_API_KEY`).

Aunque es suficiente para la etapa inicial, a medida que el sistema crezca conviene migrar a **API Keys por servicio gestionadas en base de datos**, administradas **exclusivamente mediante una herramienta CLI interna** (sin exponer endpoints HTTP para crear o rotar llaves):

- **Menor superficie de ataque:** ninguna ruta pública o del panel web puede generar o revocar credenciales de infraestructura interna.
- **Rotación y revocación sin reiniciar el backend:** desactivar una llave comprometida toma 1 segundo desde la consola del servidor.
- **Aislamiento por instancia/servicio:** cada worker o entorno (ej. `OCR Worker VPS-1`, `OCR Worker Local`, futuros workers de notificaciones o pagos) tiene su propia clave independiente.
- **Trazabilidad:** se registra `last_used_at` para saber cuándo se conectó por última vez cada servicio.

---

## 2. Diseño Propuesto

### 2.1 Secreto maestro (*pepper*) en `backend/.env`
- Se define una única variable de entorno en el servidor: `API_KEY_HMAC_SECRET` (mínimo 32 bytes aleatorios).
- Nunca se guarda en la base de datos.
- Todas las claves generadas se hashean con **`HMAC-SHA256(plainApiKey, API_KEY_HMAC_SECRET)`** antes de persistirse. Si alguien obtuviera un respaldo de la BD, no podría reconstruir ni usar las claves.

### 2.2 Tabla `taxiapp.service_api_keys` (migración futura)

```sql
CREATE TABLE IF NOT EXISTS {{SCHEMA}}.service_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,               -- Ej. "OCR Worker VPS Producción"
  service_type VARCHAR(50) NOT NULL,        -- Ej. "OCR_WORKER", "DISPATCH_WORKER"
  key_prefix VARCHAR(20) NOT NULL,          -- Ej. "atx_live_9f2a" (visible para identificarla)
  key_hash CHAR(64) NOT NULL UNIQUE,        -- HMAC-SHA256 en hex (nunca texto plano)
  scopes TEXT[] NOT NULL DEFAULT '{}',      -- Ej. ARRAY['ocr:verifications']
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  expires_at TIMESTAMPTZ NULL,
  last_used_at TIMESTAMPTZ NULL,
  revoked_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_service_api_keys_active_hash
  ON {{SCHEMA}}.service_api_keys (key_hash)
  WHERE is_active = TRUE;
```

### 2.3 Aplicación CLI interna (solo consola de operaciones)

Ubicación sugerida: `backend/src/cli/service-keys.cli.ts` ejecutada mediante scripts npm en el servidor/operador:

| Comando | Acción |
|---|---|
| `npm --workspace=@taxiapp/backend run keys:create -- --service OCR_WORKER --name "VPS-1" --scopes ocr:verifications [--expires-days 180]` | Genera `atx_live_<64 hex>`, guarda únicamente `key_hash` + `key_prefix` en BD e imprime la clave completa **una sola vez** en consola. |
| `npm --workspace=@taxiapp/backend run keys:list [--service OCR_WORKER]` | Lista todas las claves mostrando `id`, `name`, `service_type`, `key_prefix`, `is_active`, `last_used_at` y `expires_at` (nunca la clave real). |
| `npm --workspace=@taxiapp/backend run keys:rotate -- --id <uuid> [--grace-hours 24]` | Crea una nueva clave con los mismos `service_type`/`scopes` y programa `expires_at` en la clave anterior para rotar sin tiempo de inactividad. |
| `npm --workspace=@taxiapp/backend run keys:revoke -- --id <uuid>` | Marca `is_active = FALSE` y `revoked_at = NOW()` de forma inmediata. |

---

## 3. Cambios en el Backend (`WorkerApiKeyGuard` → `ServiceApiKeyGuard`)

1. Recibe el header `X-Worker-Api-Key` (o `X-Service-Api-Key`).
2. Calcula `HMAC-SHA256(providedKey, API_KEY_HMAC_SECRET)`.
3. Consulta `taxiapp.service_api_keys` filtrando por `key_hash = $1`, `is_active = TRUE` y `(expires_at IS NULL OR expires_at > NOW())`.
4. Verifica que los `scopes` de la clave incluyan el scope exigido por el controlador (ej. `@RequiredServiceScope('ocr:verifications')`).
5. Actualiza `last_used_at = NOW()` de forma no bloqueante (evitando penalizar la latencia del request).

> **Transición sin cortes:** durante el despliegue inicial se puede mantener soporte temporal de fallback a `OCR_WORKER_API_KEY` mientras se genera la primera clave vía CLI, y luego retirar la variable estática.
