# Módulo: Branches (Sucursales Departamentales)

Base URL: `/api/v1/branches`

Representa las sucursales u oficinas departamentales de la empresa/sindicato en Bolivia (ej. La Paz `LP`, Santa Cruz `SC`, Cochabamba `CB`). Cada `BRANCH_ADMIN` y `DRIVER` pertenece a una sucursal y define su estrategia de cobro (`ZONE` o `TAXIMETER`).

---

## 1. Listar sucursales

- **Método y ruta:** `GET /api/v1/branches`
- **Quién puede usarlo:** Todos los usuarios autenticados (`ADMIN` y `PASSENGER` ven todas las sucursales; `BRANCH_ADMIN` y `DRIVER` ven solo su propia sucursal).
- **Headers:**
  - `Authorization: Bearer <accessToken>`

### Body
No requiere.

### Respuesta (`200 OK`)
```json
[
  {
    "id": "uuid",
    "departmentCode": "LP",
    "name": "Sucursal La Paz",
    "tariffStrategy": "ZONE",
    "isActive": true,
    "createdAt": "2026-11-17T20:00:00.000Z",
    "updatedAt": "2026-11-17T20:00:00.000Z"
  }
]
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `401` | `UNAUTHORIZED` | Falta token, token inválido/expirado o cuenta no activa. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 2. Crear sucursal

- **Método y ruta:** `POST /api/v1/branches`
- **Quién puede usarlo:** Solo `ADMIN` (administrador global).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: application/json`

### Body
```json
{
  "departmentCode": "SC",
  "name": "Sucursal Santa Cruz",
  "tariffStrategy": "TAXIMETER"
}
```
- `departmentCode` (`"LP" | "CB" | "SC" | "OR" | "PT" | "TJ" | "CH" | "BE" | "PD"`, requerido, único).
- `name` (`string`, requerido).
- `tariffStrategy` (`"ZONE" | "TAXIMETER"`, opcional, default `"TAXIMETER"`).

### Respuesta (`201 Created`)
```json
{
  "id": "uuid",
  "departmentCode": "SC",
  "name": "Sucursal Santa Cruz",
  "tariffStrategy": "TAXIMETER",
  "isActive": true,
  "createdAt": "2026-11-30T16:00:00.000Z",
  "updatedAt": "2026-11-30T16:00:00.000Z"
}
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` | Código de departamento inválido o campos faltantes. |
| `401` | `UNAUTHORIZED` | Falta token o token inválido. |
| `403` | `FORBIDDEN` | El usuario autenticado no tiene rol `ADMIN`. |
| `409` | `CONFLICT` | Ya existe una sucursal para ese `departmentCode`. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |
