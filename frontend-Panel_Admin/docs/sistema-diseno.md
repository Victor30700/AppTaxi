# Sistema de Diseño UI — **AppTaxi** (`frontend-Panel_Admin`)

Estética **"Apple Frosted Glass × Taxi Gold & Carbon Obsidian"** basada en las referencias visuales [image1OScuro.png](../../image1OScuro.png) (Modo Oscuro) e [image2Claro.png](../../image2Claro.png) (Modo Claro), reflejando exactamente el sistema implementado en el código actual.

---

## 1. Identidad de Marca Actual (`AppTaxi`)

- **Nombre visible:** `AppTaxi` (configurado en `VITE_APP_NAME`, `src/config/env.ts` e `index.html`).
- **Ícono de marca adaptable (`src/components/ui/BrandMark.tsx`):**
  - Ícono vectorial personalizado de taxi (letrero superior, carrocería, parabrisas, faros y ruedas) dentro de un squircle estilo Apple que **invierte su paleta automáticamente** al cambiar de tema:
    - **Modo Claro:** insignia dorada degradada (`#FFE066` → `#F5C518` → `#D9A306`) con destello superior blanco y taxi en **negro obsidiana (`#111311`)**.
    - **Modo Oscuro:** insignia **negro obsidiana** (`#232724` → `#090B0A`) con borde fino dorado (`#F5C518/45`), halo cálido y taxi en **amarillo oro luminoso (`#F5C518`)**.

---

## 2. Principios Visuales y Materiales (`src/index.css`)

1. **Cristal esmerilado Apple real (`backdrop-filter`), nunca cajas opacas planas:**
   - **Modo Oscuro (`[data-theme="dark"]`):** vidrio ahumado (`rgba(255,255,255,0.018–0.10)`), `blur(28px–40px) saturate(165%)`, borde hairline y destello especular superior (`inset 0 1px 0`).
   - **Modo Claro (`[data-theme="light"]`):** vidrio translúcido calibrado (`rgba(255,255,255,0.46–0.72)`), `blur(28px–40px) saturate(205%)`, doble borde Apple (borde blanco especular + halo fino exterior `1px`) y texto de alto contraste `#111311` / `#434944`.
2. **Lienzo ambiental con luz detrás del cristal (`.ambient-canvas`):**
   - **Modo Oscuro (`[data-theme="dark"]`):** fondo `#070A09` con orbe verde-esmeralda superior derecho (`rgba(34, 197, 94, 0.20)`) y orbe cálido dorado inferior izquierdo (`rgba(245, 197, 24, 0.14)`).
   - **Modo Claro (`[data-theme="light"]`):** base perlada `#ECEEE9` con luz ambiental suave en oro (`0.30`), esmeralda (`0.22`) y bruma azul (`0.14`) para que cada tarjeta, dropdown y modal refracte color real.
3. **Respuesta táctil inmediata (Apple Fluid Feel):**
   - Presión instantánea en controles interactivos (`active:scale-[0.97]` / `active:scale-95`), `caret-color: var(--brand-yellow)`, selección de texto tintada en oro y scrollbars discretos.
4. **Accesibilidad integrada:**
   - Soporte para `@media (prefers-reduced-transparency: reduce)` (superficies sólidas sin blur) y `@media (prefers-reduced-motion: reduce)`.
   - `tabular-nums` obligatorio en KPIs, teléfonos `+591`, CIs, placas, fechas y montos `Bs.`.

### Clases de Material en `src/index.css`

| Clase CSS | Propósito |
| :--- | :--- |
| `.ambient-canvas` | Contenedor raíz de pantalla con los orbes luminosos fijos detrás del cristal. |
| `.glass-panel` | Tarjeta translúcida estándar (usada en `Card variant="glass"`). |
| `.glass-panel-elevated` | Superficie principal de alto protagonismo (dropdown de sucursales, buscador global, `Card variant="elevated"`). |
| `.glass-modal` | Ventanas modales (`Modal.tsx`) y monolito central de `/login` (`blur(40px)` + `--modal-shadow`). |
| `.glass-panel-warm` | Tarjeta translúcida con tinte cálido amarillo taxi (`Card variant="warm"`). |
| `.glass-sidebar` | Rail lateral flotante oscuro de cristal humo profundo (`AdminLayout.tsx`). |
| `.glass-pill` | Cápsulas interactivas (botones secundarios, toggle Claro/Oscuro, chip de usuario, buscadores). |

---

## 3. Arquitectura del Shell (`src/components/layout/AdminLayout.tsx`)

### A. Sidebar Flotante Desplegable (Desktop + Drawer Móvil)
- **Estado plegado (`74px`) → desplegado (`248px`)** con curva suave `cubic-bezier(0.22, 1, 0.36, 1)`.
- **Despliegue automático por Hover (sin empujar el layout):** cuando no está fijado, al acercar el ratón (o enfocar con teclado) el sidebar flota sobre el contenido (`z-30`, sombra elevada) sin desplazar las tarjetas ni causar reflow.
- **Botón estacionario interno (`44px` de alto):** ubicado justo debajo del logo (`Fijar menú` / `Plegar menú`). Su ícono (`PanelLeftOpen` / `PanelLeftClose`) está anclado en la columna fija `w-11`, por lo que nunca se escapa del cursor al desplegarse.
  - Al **fijar**, reserva el ancho de `248px`, resalta en acento sutil Amarillo Taxi y guarda la preferencia en `localStorage` (`taxiapp_sidebar_pinned`).
  - Al **plegar**, se contrae de inmediato y suprime el hover hasta que el puntero salga del sidebar.
- **Ítem activo:** bloque **Amarillo Taxi `#F5C518`** en Modo Claro y **píldora blanca luminosa `#FFFFFF`** en Modo Oscuro.
- **Pie del sidebar:** acceso directo a `/profile` con avatar real (o iniciales) + nombre/rol, y botón **Cerrar sesión** (`LogOut`).
- **Móvil (`< 640px`):** se oculta el rail y se habilita un drawer lateral glass con scrim oscurecido.

### B. Topbar Translúcido
- **Izquierda — Espacio de trabajo (`BranchContext`):**
  - Para `ADMIN`: dropdown interactivo `glass-panel-elevated` con opción **Todas las sucursales (Global)**, lista de sucursales (`LP`, `SC`, `CB`...) y acceso directo a `/branches`.
  - Para `BRANCH_ADMIN`: indicador fijo de solo lectura con su sucursal asignada.
- **Centro — Buscador Global (`GlobalSearchBar.tsx`):** cápsula `glass-pill` con atajo `Ctrl+K` que consulta en paralelo móviles, conductores y vehículos respetando la sucursal seleccionada.
- **Derecha:** badge en vivo de salud del backend (`GET /api/v1/health`), `ThemeToggleButton` cápsula (`Claro` / `Oscuro`) y píldora de usuario enlazada a `/profile`.

---

## 4. Biblioteca de Componentes UI (`src/components/ui/`)

### Implementados actualmente
| Componente | Archivo | Características clave |
| :--- | :--- | :--- |
| `BrandMark` | `BrandMark.tsx` | Ícono de taxi premium negro/amarillo adaptable al tema (`sm`, `md`). |
| `Button` | `Button.tsx` | Variantes `primary` (oro con brillo superior), `secondary` (`glass-pill`), `ghost`, `danger`; tamaños `sm`/`md`/`lg`; `isLoading` y `active:scale-[0.97]`. |
| `Input` | `Input.tsx` | Altura `44px`, borde translúcido, soporte `leftIcon`, `readOnly` con borde punteado, `error`, `hint` y toggle ver/ocultar contraseña integrado. |
| `Select` | `Select.tsx` | Altura `44px`, estilo idéntico a `Input`, chevron `lucide-react`, soporte para opciones `disabled` y mensajes de error. |
| `Modal` | `Modal.tsx` | Ventana `.glass-modal` (`rounded-[24px]`, `blur 40px`) sobre `--modal-scrim` ligero (`rgba(17,22,19,0.24)` en claro / `0.56` en oscuro + `backdrop-blur-[3px]`) para que el fondo se trasluzca esmerilado. |
| `Card` | `Card.tsx` | Variantes `glass`, `elevated`, `warm` + subcomponentes `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`. |
| `Badge` | `Badge.tsx` | Cápsula translúcida con borde tintado y punto luminoso (`success`, `warning`, `danger`, `neutral`, `brand`). |
| `ThemeToggleButton` | `ThemeToggleButton.tsx` | Cápsula glass Sol/Luna sincronizada con `ThemeContext` (`taxiapp_theme`). |
| `ImageDropzone` | `ImageDropzone.tsx` | Zona drag & drop (`JPEG/PNG/WEBP <= 5 MB`), visor lightbox de zoom y refresco de Signed URLs (`300 s`). |
| `AsyncCombobox` | `AsyncCombobox.tsx` | Selector Apple Glass con búsqueda server-side (`?search=&limit=20`) y slot de acción rápida en pie. |

*(Todos los componentes planificados del sistema de diseño están implementados.)*

---

## 5. Vistas Especiales Destacadas

- **Pantalla `/login` (`LoginPage.tsx`):** Monolito central único de alto porte (`max-w-[540px]`, `rounded-[30px]`, `.glass-modal`), iluminación arquitectónica cenital sobria monocromática (`#050706` en oscuro / `#E8EBE6` en claro, sin excesos neón), anillos concéntricos hairline, ícono `BrandMark` de `64x64px`, titular `34px`, inputs `48px` y CTA `52px` en Amarillo Taxi.
- **Tarjeta de Telemetría Radial (`FleetTelemetryCard.tsx` en `/`):** Anillo SVG multi-segmento luminoso estilo Apple Activity Ring con control segmentado (`Flota` / `Verificación CI` / `Titularidad`), hover interactivo que resalta arcos y actualiza el contador central, leyenda clicable y franja inferior de 3 indicadores de pulso.
- **Impresión de Ficha Técnica (`@media print` en `index.css`):** Oculta sidebar, topbar y botones `.no-print` al imprimir `/mobile-units/:id`.

---

## 6. Escala Tipográfica

- **Fuente:** `Inter`, `-apple-system`, `BlinkMacSystemFont`, `'SF Pro Display'`, `sans-serif`.
- **Título de página (`h1`):** `28px`, `font-weight: 700`, `tracking: -0.025em`.
- **Título de modal / sección (`h2`):** `18px` (`-0.02em`) y título de tarjeta `16px` (`-0.015em`).
- **Valor KPI:** `30px`, `font-weight: 700`, `tracking: -0.02em`, `tabular-nums`.
- **Cuerpo / Inputs:** `13.5px–14px`, `tracking: 0`.
