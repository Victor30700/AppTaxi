# Documentación Frontend — **AppTaxi** (`frontend-Panel_Admin` / `@taxiapp/frontend`)

Documentación técnica, arquitectura, sistema de diseño y plan de trabajo del **Panel Administrativo Web** de **AppTaxi**, alineado 100% con los contratos actuales del backend (`backend/docs/`).

---

## Índice de Documentos

| Documento | Descripción |
| :--- | :--- |
| [ContextNewChat.md](./ContextNewChat.md) | **Resumen de traspaso para un nuevo chat de IA:** estado exacto del proyecto, decisiones de diseño, rutas, convenciones y pendientes. |
| [arquitectura.md](./arquitectura.md) | Stack instalado, estructura real de carpetas, cliente HTTP con auto-refresh, control de acceso (`ADMIN` vs `BRANCH_ADMIN`), code splitting y Signed URLs. |
| [sistema-diseno.md](./sistema-diseno.md) | Sistema visual **"Apple Frosted Glass × Taxi Gold & Carbon Obsidian"** en Modo Claro y Modo Oscuro, tokens CSS, `BrandMark` adaptable y componentes UI. |
| [mapa-backend-frontend.md](./mapa-backend-frontend.md) | Matriz de correspondencia entre `backend/docs/*` y las vistas del frontend, cambios frente al scaffold anterior y brechas pendientes con backend. |
| [plan-de-trabajo.md](./plan-de-trabajo.md) | Roadmap completo de Fases 1 a 6 (todas implementadas) con checklist de QA y entregables. |

### Especificaciones por Bloque Funcional (`modulos/`)

| Documento | Módulos del Backend que cubre |
| :--- | :--- |
| [modulos/auth-y-sucursales.md](./modulos/auth-y-sucursales.md) | `auth`, `health-catalogs`, `branches`, `users` |
| [modulos/conductores-y-socios.md](./modulos/conductores-y-socios.md) | `drivers`, `partners`, `uploads` (avatar y CI) |
| [modulos/vehiculos-y-moviles.md](./modulos/vehiculos-y-moviles.md) | `vehicles` (marcas, modelos, flota), `mobile-units` (grupos, tipos, números, móviles), `uploads` (fotos etiquetadas) |

---

## Stack Base y Entorno Local

- **Framework:** React 19 + TypeScript 5.7 + Vite 6 (`http://localhost:5173`)
- **Backend API:** NestJS (`http://localhost:3000/api/v1`) — Swagger en `http://localhost:3000/docs`
- **Monorepo:** npm workspaces (`@taxiapp/shared`, `@taxiapp/backend`, `@taxiapp/frontend`)

### Variables de Entorno (`frontend-Panel_Admin/.env`)

```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
VITE_APP_NAME="AppTaxi"
```

### Comandos desde la raíz del monorepo

```bash
# Levantar backend
npm run dev:backend

# Levantar panel administrativo
npm run dev:frontend

# Compilar todo el monorepo (shared -> backend -> frontend)
npm run build
```

---

## Convenciones de Trabajo

1. **Fuente de verdad de contratos:** Toda pantalla y formulario debe respetar los DTOs, validaciones y códigos de error documentados en `backend/docs/`.
2. **Validación estricta en backend (`forbidNonWhitelisted: true`):** Nunca enviar propiedades extra ni `undefined` innecesarios en los payloads `POST`/`PATCH` para evitar errores `400 BAD_REQUEST`.
3. **Aislamiento por sucursal (`branchId`):**
   - `ADMIN`: elige la sucursal activa desde el selector superior o en el formulario (`branchId` obligatorio en altas).
   - `BRANCH_ADMIN`: opera exclusivamente sobre su propia sucursal (`user.branchId`); el selector global se muestra bloqueado/solo lectura.
4. **Actualización viva:** Al cerrar cada fase del [plan-de-trabajo.md](./plan-de-trabajo.md), marcar el estado de los entregables y registrar cualquier ajuste de contrato acordado con backend.
