# Mapeo Backend ↔ Frontend y Análisis de Brechas

Este documento conecta cada endpoint documentado en `backend/docs/` con su vista correspondiente en `@taxiapp/frontend` y documenta explícitamente los cambios frente al prototipo anterior.

---

## 1. Cambios Arquitectónicos vs. Prototipo Anterior (`frontend/src/App.tsx`)

El scaffold inicial de `frontend/` y `shared/src/index.ts` fue planteado para un modelo multi-tenant antiguo. El backend actual implementado por el equipo evolucionó a un modelo **Single-Instance Multi-Branch (Sucursales Departamentales)**:

| Concepto Anterior (Obsoleto) | Modelo Actual del Backend (`backend/docs/`) | Impacto en Frontend |
| :--- | :--- | :--- |
| `Tenants` + header `x-tenant-id` | `Branches` (Sucursales departamentales) + `branchId` en query/body | Eliminar `x-tenant-id`; el selector del Topbar lista `GET /api/v1/branches`. |
| Roles `SUPERADMIN` / `TENANT_ADMIN` | Roles `ADMIN` / `BRANCH_ADMIN` | Actualizar guards, etiquetas de UI y lógica de permisos. |
| Campos en español (`nombre`, `dni`, `placa`, `anio`, `nroMovil`) | Campos en inglés camelCase (`firstName`, `lastName`, `ciNumber`, `plate`, `year`, `mobileNumber`) | Reemplazar DTOs en `frontend` (y coordinar actualización de `@taxiapp/shared`). |
| `mobileTypeIds: string[]` (selección múltiple) | `mobileTypeId: string` (UUID único) | Usar select simple de Tipo de Móvil en *Nuevo/Editar Móvil*. |
| `AffiliateType` único en todos lados | `drivers`: `SOCIO_TITULAR \| INQUILINO \| ASALARIADO`; `partners` y `mobile-units`: `SOCIO \| INQUILINO` | Separar enums/opciones según módulo para evitar `400 VALIDATION_ERROR`. |
| 1 foto de CI y 1 foto de vehículo | CI en 2 lados (`ci-front`, `ci-back` con Signed URL 300s) + Vehículo con 6 tags (`FRONT`, `BACK`, `SIDE_LEFT`, `SIDE_RIGHT`, `INTERIOR`, `PLATE`) | Diseñar UI de doble carga para CI y galería de 6 slots para vehículo. |

---

## 2. Matriz de Endpoints del Backend → Pantallas del Frontend

### Salud y Catálogos (`backend/docs/health-catalogs.md`)
| Endpoint | Uso en Frontend |
| :--- | :--- |
| `GET /api/v1/health` | Tarjeta de estado del sistema en el Sidebar (DB conectada / degradada). |
| `GET /api/v1/catalogs/bolivia-departments` | Select de `departmentCode` en Sucursales y `ciIssuedDept` (Expedido) en Conductores. |

### Autenticación y Usuarios (`backend/docs/auth.md`, `backend/docs/users.md`)
| Endpoint | Uso en Frontend |
| :--- | :--- |
| `POST /api/v1/auth/login` | Pantalla `/login` (email o celular + contraseña). |
| `POST /api/v1/auth/refresh-token` | Interceptor automático en `api-client.ts` al recibir `401`. |
| `GET /api/v1/auth/me` | Hidratación de sesión al iniciar/recargar la app. |
| `PATCH /api/v1/users/me` | Pantalla `/profile` para editar nombre, apellido y celular propio. |
| `POST /api/v1/users/branch-admins` | Modal *Nuevo Administrador de Sucursal* (solo `ADMIN`). |
| `PATCH /api/v1/users/:id/status` | Acciones de activar/desactivar/suspender cuentas desde listado/detalle de conductores (y otros usuarios para `ADMIN`). |

### Sucursales (`backend/docs/branches.md`)
| Endpoint | Uso en Frontend |
| :--- | :--- |
| `GET /api/v1/branches` | Selector de sucursal en Topbar y tabla de `/branches`. |
| `POST /api/v1/branches` | Modal *Nueva Sucursal* (solo `ADMIN`), con departamento y estrategia `ZONE` / `TAXIMETER`. |

### Conductores (`backend/docs/drivers.md`, `backend/docs/uploads.md`)
| Endpoint | Uso en Frontend |
| :--- | :--- |
| `GET /api/v1/drivers` | Directorio `/drivers` (filtros `branchId`, `verificationStatus`, `search`) y autocomplete (`onlyAvailable=true`) en *Nuevo Móvil*. |
| `POST /api/v1/drivers` | Formulario `/drivers/new`. |
| `GET /api/v1/drivers/:id` | Ficha detallada `/drivers/:id` con fotos CI firmadas y estado. |
| `PATCH /api/v1/drivers/:id` | Formulario de edición de conductor. |
| `PATCH /api/v1/drivers/:id/verify` | Panel de revisión documental (`APPROVED` / `REJECTED` / `PENDING` + `notes`). |
| `POST /api/v1/uploads/profile-avatar` | Subida de avatar propio (sin `targetUserId`) o de conductor (`?targetUserId=:driverId`). |
| `POST /api/v1/uploads/driver-ci/:driverId/:side` | Subida de `ci-front` y `ci-back` con previsualización inmediata usando `signedUrl`. |

### Socios e Inquilinos (`backend/docs/partners.md`)
| Endpoint | Uso en Frontend |
| :--- | :--- |
| `GET /api/v1/partners` | Directorio `/partners` y autocomplete en *Nuevo Móvil* cuando `driverIsOwner = false`. |
| `POST /api/v1/partners` | Modal/formulario de registro de socio o inquilino propietario. |
| `GET /api/v1/partners/:id` | Detalle / precarga de edición de socio. |
| `PATCH /api/v1/partners/:id` | Edición de datos y activación/desactivación (`isActive`). |

### Vehículos y Catálogo Marca/Modelo (`backend/docs/vehicles.md`, `backend/docs/uploads.md`)
| Endpoint | Uso en Frontend |
| :--- | :--- |
| `GET /api/v1/vehicle-brands` / `POST /api/v1/vehicle-brands` | Select de marca + creación rápida inline o en modal de catálogos. |
| `GET /api/v1/vehicle-models?brandId=...` / `POST /api/v1/vehicle-models` | Select dependiente en cascada + creación rápida de modelo. |
| `GET /api/v1/vehicles` | Inventario `/vehicles` (filtros `status`, `brandId`, `modelId`, `search`) y autocomplete (`onlyAvailable=true`) en *Nuevo Móvil*. |
| `POST /api/v1/vehicles` | Formulario `/vehicles/new`. |
| `GET /api/v1/vehicles/:id` | Detalle de vehículo + galería de fotos etiquetadas. |
| `PATCH /api/v1/vehicles/:id` | Edición de vehículo y cambio de `status` (`ACTIVE`, `INACTIVE`, `MAINTENANCE`). |
| `POST /api/v1/uploads/vehicle-photo/:vehicleId/:tag` | Carga individual por slot: `FRONT`, `BACK`, `SIDE_LEFT`, `SIDE_RIGHT`, `INTERIOR`, `PLATE`. |

### Móviles (`backend/docs/mobile-units.md`)
| Endpoint | Uso en Frontend |
| :--- | :--- |
| `GET /api/v1/mobile-groups` / `POST /api/v1/mobile-groups` | Select de Grupo (`A`–`Z`) y creación de grupos adicionales. |
| `GET /api/v1/mobile-types` / `POST /api/v1/mobile-types` | Select de Tipo de Móvil (`Automóvil`, `Minivan`, `Carga`, `Vagoneta`) y alta de nuevos tipos. |
| `GET /api/v1/mobile-units/available-numbers` | Selector inteligente de `mobileNumber` libre por rango (`from`, `to`) en la sucursal. |
| `GET /api/v1/mobile-units` | Listado operativo `/mobile-units` con filtros (`groupId`, `mobileTypeId`, `isActive`, `search`). |
| `POST /api/v1/mobile-units` | Flujo `/mobile-units/new` (Conductor + Vehículo + Propietario/Socio + Grupo + Tipo + Nro. Móvil). |
| `GET /api/v1/mobile-units/:id` | Ficha consolidada del móvil (resumen de conductor, vehículo, propietario y grupo). |
| `PATCH /api/v1/mobile-units/:id` | Reasignación de vehículo/conductor, cambio de número o desactivación (`isActive: false`, liberando el vehículo). |

---

## 3. Brechas Detectadas (Pendientes en Backend para Coordinar)

Estas funcionalidades aparecen en la visión original del producto pero aún **no tienen endpoint en `backend/docs/`**. En el frontend se dejarán señalizadas o desacopladas para conectarlas apenas el backend las publique:

1. **Listado de `BRANCH_ADMIN` (`GET /api/v1/users/branch-admins` o `GET /api/v1/users`):** actualmente existe `POST /api/v1/users/branch-admins` y `PATCH /api/v1/users/:id/status`, pero falta el listado para administrar los `BRANCH_ADMIN` ya creados en pantalla.
2. **Edición / activación de sucursales (`PATCH /api/v1/branches/:id`):** actualmente solo existe `GET` y `POST`.
3. **Módulo de Kardex (Conductores, Vehículos y Líneas Titulares):** aún no existen endpoints de historial de eventos; mientras tanto, `GET /api/v1/mobile-units/:id` cubrirá la **Ficha Consolidada del Móvil**.
4. **Módulo de Viajes, Tarifas y Flota en Tiempo Real:** los gráficos de *Viajes de hoy / Ingresos / Conductores en línea* de los mockups (`image1OScuro.png` / `image2Claro.png`) se alimentarán primero con **métricas reales de flota registrada** (móviles activos, conductores aprobados vs pendientes, vehículos disponibles vs asignados, sucursales) y se dejarán tarjetas preparadas para conectar viajes/Socket.io en una fase posterior.
5. **Verificación OCR automática (CI y Placas):** prevista en `backend/docs/mejoras/verificacion-ci-automatica.md`; el frontend ya dejará visible `verificationNotes` y la etiqueta `PLATE` para integrarse sin fricción cuando exista el worker.
6. **Paginación por páginas (`page`, `offset`, `total`):** actualmente los listados (`drivers`, `partners`, `vehicles`, `mobile-units`) solo soportan `limit` (`1..100`, pensado para buscadores/autocomplete) y devuelven un arreglo plano. Por decisión de equipo no se implementará paginación artificial en frontend hasta que el backend exponga paginación real.
