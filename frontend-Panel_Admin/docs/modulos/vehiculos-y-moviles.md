# Especificación Frontend: Vehículos y Móviles

Cubre los módulos backend: `vehicles.md`, `mobile-units.md` y `uploads.md` (sección 3).

---

## 1. Vehículos (`/vehicles`)

### A. Catálogo en Cascada Marca → Modelo
- **Endpoints:**
  - `GET /api/v1/vehicle-brands` | `POST /api/v1/vehicle-brands`
  - `GET /api/v1/vehicle-models?brandId=<uuid>` | `POST /api/v1/vehicle-models`
- **Comportamiento UX:**
  - Al cambiar de **Marca**, limpiar el **Modelo** seleccionado y consultar únicamente los modelos de esa `brandId`.
  - Incluir botón inline **`+`** junto a Marca y Modelo para crear al vuelo (ej. agregar `"Suzuki"` o `"Swift"`) sin perder los demás campos del formulario; al crear, seleccionar automáticamente el ítem nuevo.
  - Manejar `409 CONFLICT` si la marca o el modelo ya existen (comparación case-insensitive en backend).

### B. Listado de Vehículos (`/vehicles`)
- **Endpoint:** `GET /api/v1/vehicles`
- **Filtros:** `branchId` (`ADMIN`), `status` (`ACTIVE`, `MAINTENANCE`, `INACTIVE`), `onlyAvailable`, `brandId`, `modelId`, `search` (placa, marca, modelo o color).
- **Columnas:** Miniatura (`photoUrl` o placeholder), Placa (`tabular-nums`, negrita), Marca y Modelo, Año, Color, Estado (`ACTIVE` / `MAINTENANCE` / `INACTIVE`), Asignación (`Disponible` verde vs `Asignado` neutro) y Acciones (`Ver / Fotos`, `Editar`).

### C. Crear / Editar Vehículo (`/vehicles/new`, `/vehicles/:id/edit`)
- **Endpoints:** `POST /api/v1/vehicles` | `PATCH /api/v1/vehicles/:id`
- **Campos:**
  - `branchId` *(obligatorio para `ADMIN` en alta)*
  - `brandId`, `modelId` *(cascada obligatoria)*
  - `plate` *(requerido; mostrar ayuda visual de formato ej. `2458-XYZ`; manejar `409 CONFLICT` por placa duplicada)*
  - `year` *(entero entre `1950` y `año actual + 1`)*
  - `color` *(requerido)*
  - `status` *(solo en `PATCH`: `"ACTIVE" | "INACTIVE" | "MAINTENANCE"`)*

### D. Detalle y Galería de 6 Fotos Etiquetadas (`/vehicles/:id`)
- **Endpoint:** `POST /api/v1/uploads/vehicle-photo/:vehicleId/:tag`
- **Grid de 6 slots estandarizados:**
  1. `FRONT` — **Frontal** *(etiqueta destacada: "Portada principal")*
  2. `PLATE` — **Placa enfocada** *(etiqueta destacada: "Para verificación de placa / OCR")*
  3. `BACK` — **Trasera**
  4. `SIDE_LEFT` — **Costado izquierdo**
  5. `SIDE_RIGHT` — **Costado derecho**
  6. `INTERIOR` — **Interior / Asientos**
- Cada slot muestra la foto actual desde `vehicle.photos` (si existe), su `updatedAt`, visor ampliado y botón para subir/reemplazar (`JPEG/PNG/WEBP` <= `5 MB`).

---

## 2. Móviles (`/mobile-units`)

Empareja un **Conductor disponible** + un **Vehículo disponible** + un **Propietario (el mismo conductor o un socio)** bajo un **Número de Móvil** único por sucursal.

### A. Catálogos de Móvil (Modal / Pestaña de Configuración)
- **Grupos (`Grupo A` .. `Grupo Z`):** `GET /api/v1/mobile-groups` y `POST /api/v1/mobile-groups` (`code`, `name` opcional).
- **Tipos de Móvil (`Automóvil`, `Minivan`, `Carga`, `Vagoneta`):** `GET /api/v1/mobile-types` y `POST /api/v1/mobile-types` (`name`, `description`).

### B. Listado Operativo (`/mobile-units`)
- **Endpoint:** `GET /api/v1/mobile-units`
- **Filtros:** `branchId` (`ADMIN`), `groupId`, `mobileTypeId`, `isActive` (`Activos` / `Inactivos` / `Todos`), `search` (número de móvil, placa, nombre o CI del conductor).
- **Columnas:**
  1. **Nro. Móvil** (badge destacado con `tabular-nums`, ej. `#15`)
  2. **Conductor** (`driver.fullName`, `driver.ciFormatted`, `driver.phone`)
  3. **Vehículo** (miniatura `vehicle.photoUrl`, `plate`, `brandName modelName (year)`)
  4. **Grupo y Tipo** (`group.name` · `mobileType.name`)
  5. **Propietario** (`owner.fullName`, etiqueta `Conductor` o `Socio` + `affiliateType`)
  6. **Estado** (`Activo` / `Inactivo`) y Acciones (`Ver ficha`, `Editar`, `Desactivar`).

### C. Crear Nuevo Móvil (`/mobile-units/new`)
- **Endpoint principal:** `POST /api/v1/mobile-units`
- **Flujo guiado del formulario:**
  1. **Sucursal** *(si es `ADMIN`, debe estar definida antes de cargar números disponibles, conductores y vehículos).*
  2. **Número de Móvil (`mobileNumber`):**
     - Consulta `GET /api/v1/mobile-units/available-numbers?branchId=...&from=1&to=100`.
     - Selector interactivo con búsqueda rápida y control para ampliar rango (ej. `1–100`, `101–200`, hasta rango de 500 por consulta) mostrando visualmente los números libres.
  3. **Grupo (`groupId`) y Tipo de Móvil (`mobileTypeId`):** selects simples con acceso rápido a crear nuevo grupo/tipo.
  4. **Conductor (`driverId`):** `AsyncCombobox` conectado a `GET /api/v1/drivers?onlyAvailable=true&search=...`. Muestra nombre, CI y celular.
  5. **Vehículo (`vehicleId`):** `AsyncCombobox` conectado a `GET /api/v1/vehicles?onlyAvailable=true&search=...`.
     - **Regla visual clave:** al elegir un vehículo, se rellena automáticamente un panel **solo lectura** (borde punteado `--border-dashed`) con: Foto, Marca, Modelo, Placa, Año y Color.
  6. **Propietario del Móvil:**
     - Switch **`¿El conductor es el propietario?` (`driverIsOwner`)**:
       - **`true`:** oculta el buscador de socios, muestra tarjeta resumen solo lectura con los datos del conductor elegido y envía `ownerPartnerId: null`.
       - **`false`:** habilita `AsyncCombobox` de socios (`GET /api/v1/partners?isActive=true&search=...`) + botón **"+ Registrar socio"** y exige `ownerPartnerId`.
     - Campos complementarios: `entryDate` (`YYYY-MM-DD`) y `affiliateType` (`"SOCIO" | "INQUILINO"`).

### D. Ficha Consolidada y Edición (`/mobile-units/:id`)
- **Endpoints:** `GET /api/v1/mobile-units/:id` | `PATCH /api/v1/mobile-units/:id`
- **Ficha Consolidada:** vista limpia (y amigable para imprimir) con 4 bloques: Resumen del Móvil (`mobileNumber`, `group`, `mobileType`, `isActive`), Conductor asignado, Vehículo asignado y Propietario.
- **Edición y Desactivación:**
  - Permite cambiar `mobileNumber`, `driverId`, `vehicleId`, `groupId`, `mobileTypeId`, `driverIsOwner`/`ownerPartnerId`, `entryDate`, `affiliateType` o `isActive`.
  - **Confirmación de desactivación (`isActive: false`):** mostrar aviso explícito indicando que al desactivar el móvil, el vehículo quedará automáticamente liberado (`isAssigned = false`) y disponible para otro móvil.
