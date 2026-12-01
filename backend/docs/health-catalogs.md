# Módulo: Health & Catalogs

Base URL: `/api/v1`

---

## 1. Estado del servidor y base de datos

- **Método y ruta:** `GET /api/v1/health`
- **Acceso:** Público
- **Headers:** Ninguno

### Body
No requiere.

### Respuesta (`200 OK`)
```json
{
  "status": "ok",
  "service": "taxiapp-backend",
  "database": {
    "connected": true,
    "schema": "taxiapp",
    "postgresVersion": "PostgreSQL 17.x ...",
    "postgisVersion": "3.x ... | null"
  },
  "timestamp": "2026-11-30T16:00:00.000Z"
}
```
*(Si falla la conexión a PostgreSQL, devuelve `status: "degraded"` y `database.connected: false` con `database.error`.)*

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno inesperado del servidor. |

---

## 2. Catálogo de departamentos de Bolivia

- **Método y ruta:** `GET /api/v1/catalogs/bolivia-departments`
- **Acceso:** Público
- **Headers:** Ninguno

### Body
No requiere.

### Respuesta (`200 OK`)
```json
[
  { "code": "LP", "name": "La Paz" },
  { "code": "CB", "name": "Cochabamba" },
  { "code": "SC", "name": "Santa Cruz" },
  { "code": "OR", "name": "Oruro" },
  { "code": "PT", "name": "Potosí" },
  { "code": "TJ", "name": "Tarija" },
  { "code": "CH", "name": "Chuquisaca" },
  { "code": "BE", "name": "Beni" },
  { "code": "PD", "name": "Pando" }
]
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno inesperado del servidor. |
