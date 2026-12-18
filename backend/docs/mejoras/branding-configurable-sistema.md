# Mejora Futura: Nombre y Logo de la Aplicación Configurables desde el Panel Administrador

> **Estado: IMPLEMENTADO** (migración `016_system_settings.sql`). Ver documentación vigente en [../system-settings.md](../system-settings.md).

## Objetivo
Permitir que el administrador global (`ADMIN`) configure el **nombre del sistema/sindicato** y el **logotipo institucional** desde una sección de **Configuración del Sistema** en el Panel Administrador, para que tanto la interfaz web como los reportes PDF generados por el backend (Kardex de Vehículos, Kardex de Conductores y futuros reportes) y correos transaccionales adopten automáticamente la nueva identidad visual sin requerir redeploy ni cambios en variables de entorno.

---

## Situación Actual
- **Nombre de la empresa/sistema:** se lee desde la variable de entorno `COMPANY_NAME` (con fallback a `AppTaxi`).
- **Logotipo en reportes PDF:** actualmente se incrusta el monograma vectorial SVG de `AppTaxi` de forma fija en `backend/src/infrastructure/pdf/kardex-pdf-builder.ts`.

---

## Propuesta de Implementación

### 1. Persistencia en Base de Datos (`taxiapp.system_settings`)
Crear una tabla de configuración global de fila única (o clave-valor tipada) en el esquema `taxiapp`:
- `app_name VARCHAR(120) NOT NULL DEFAULT 'AppTaxi'` — Nombre visible del sistema / sindicato.
- `logo_storage_path TEXT NULL` — Ruta en Supabase Storage del logo subido (ej. PNG/SVG/WebP optimizado en bucket público `branding` o `avatars`).
- `logo_url TEXT NULL` — URL pública del logotipo vigente.
- `updated_by_user_id UUID REFERENCES taxiapp.users(id)`
- `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`

### 2. Endpoints de Configuración (Solo `ADMIN`)
- `GET /api/v1/system-settings` — Consulta el nombre y logo vigentes (público o autenticado para cargar el branding en login y panel).
- `PATCH /api/v1/system-settings` — Actualiza el nombre de la aplicación/sindicato (`appName`).
- `POST /api/v1/uploads/system-logo` — Sube y optimiza el nuevo logotipo (PNG/SVG/WebP), reemplaza el anterior en Storage y actualiza `logo_storage_path` / `logo_url`.

### 3. Integración Automática en Reportes PDF y Correos
- **Reportes PDF (`KardexPdfGeneratorPort` / `kardex-pdf-builder.ts`):**
  - Leer `appName` y `logo` desde `SystemSettingsRepositoryPort` (con caché corta en memoria, ej. 5 minutos, invalidada al actualizar configuración).
  - Si existe un logo configurado (PNG/JPEG/SVG), pasarlo ya resuelto (buffer/data URL o SVG string) en el payload del `worker_thread` para renderizarlo en la cabecera del PDF **sin habilitar descargas externas dentro del worker**.
  - Si no hay logo personalizado configurado, mantener como fallback el monograma SVG por defecto de AppTaxi.
- **Correos transaccionales (Brevo):** usar `appName` como nombre de remitente/cabecera en los correos de bienvenida y recuperación OTP.
- **Panel Admin (Frontend):** mostrar el nombre y logo configurados en el sidebar, pestaña del navegador y pantalla de login.
