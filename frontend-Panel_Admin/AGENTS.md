# AGENTS.md — Guía de Diseño, UX e Ingeniería (AppTaxi · Panel Administrativo)

Este archivo define las reglas obligatorias de diseño, experiencia de usuario, arquitectura y comunicación con backend para cualquier agente o desarrollador que trabaje en `frontend-Panel_Admin`.

---

## 1. Identidad Visual y Sistema de Diseño

La aplicación sigue el sistema **Warm Bento Editorial & Obsidian Contrast**, con soporte completo de **modo claro** y **modo oscuro**.

### Tipografía
- Fuente principal: **Sora** (`400..800`) con fallback `Inter`.
- Usar siempre la clase `.tabular-nums` en métricas, placas, teléfonos, CIs, fechas y contadores para mantener alineación numérica.

### Paleta Oficial (Tokens en `src/styles/tokens.css`)
La paleta se organiza en **2 capas** dentro de `src/styles/tokens.css` (importado por `src/index.css` junto con `base.css` y `components.css`):
- **Capa 1 (Primitivos)**: `--palette-*` (donde se edita la paleta global para rebranding).
- **Capa 2 (Semánticos Light/Dark)**: lo único que deben consumir `src/ui/` y `src/features/`. **Prohibido escribir colores hexadecimales sueltos** en componentes o features (excepto colores oficiales de banderas en `CountryFlagSvg`).

Resumen de valores actuales:
- **Modo Claro**:
  - Canvas cálido (Alabaster): `#F6F1E7` (`--bg-canvas`)
  - Contenedor / Shell: `#FAF7F1` (`--bg-shell`)
  - Tarjetas Bento: `#FFFFFF` (`--bg-card`)
  - Superficies sutiles: `#FBF9F4` (`--bg-surface-muted`)
- **Modo Oscuro**:
  - Canvas obsidiana profundo: `#09090B` (`--bg-canvas`)
  - Contenedor / Shell: `#101014` (`--bg-shell`)
  - Tarjetas Bento: `#16161B` (`--bg-card`)
  - Superficies sutiles: `#1C1C22` (`--bg-surface-muted`)
- **Paneles ancla y Sidebar Rail**: `#0B0B0D` (`--bg-obsidian`).
- **Acentos oficiales**:
  - Electric Lime: `#DBF168`
  - Periwinkle Blue: `#688AF1`
  - Mint Sage: `#8FD9BF`
  - Soft Lavender: `#8E86C6`

### Regla Crítica de Contraste (Botones, Pills Activos y Badges)
- **SIEMPRE** usar `bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)]` para botones primarios, tabs activos, chips seleccionados, días seleccionados del calendario y botones de paginación activos.
  - En modo claro resuelve a fondo `#0B0B0D` con texto `#FFFFFF`.
  - En modo oscuro resuelve a fondo `#DBF168` con texto `#09090B`.
- **NUNCA** usar `bg-[var(--brand-yellow)] text-[#111311]` ni gradientes ámbar heredados (`from-amber-300`), ya que producen texto oscuro sobre fondo oscuro en modo claro.
- Para distintivos de alto contraste (ej. `#15` de móvil o avatares sobre obsidiana), usar `bg-[var(--anchor-surface-bg)] text-[var(--anchor-surface-ink)]` (o `bg-[var(--accent-lime)] text-[var(--accent-lime-ink)]`).
- Usar las variantes armonizadas de `Badge` (`success`, `warning`, `danger`, `info`, `neutral`) sin sombras neón ni `backdrop-blur`.

---

## 2. Principios de UX y Anti-Saturación

1. **Mostrar solo lo que el usuario necesita y va a usar**:
   - No sobrecargar pantallas con secciones decorativas, métricas técnicas o controles redundantes.
   - **Prohibido exponer textos internos o técnicos al usuario final**: nunca mostrar nombres de base de datos, servicios o parámetros internos como `PostgreSQL`, `Supabase Auth`, `Supabase Storage`, `BRANCH_ADMIN`, `GET /api/v1/...`, `onlyAvailable=true`, `isAssigned = false`, `FRONT` o estados técnicos del servidor (`API operativa`, `Servicio operativo`).
2. **Cero duplicación de controles**:
   - Un solo botón claro por acción principal (no repetir el mismo botón en header, tarjetas y tablas).
   - No agregar "Mi perfil" en el menú principal del sidebar: el acceso al perfil ya vive en el avatar/nombre inferior del sidebar.
   - Ocultar el selector de sucursal superior (`src/ui/templates/AdminShell.tsx`) en `/profile` y en todas las subrutas de creación, edición y detalle (`/drivers/*`, `/vehicles/*`, `/mobile-units/*`).
3. **Responsividad obligatoria en todo tipo de pantallas**:
   - Toda vista debe funcionar sin desbordamientos horizontales en móvil (`< 640px`), tablet (`640px–1024px`) y escritorio (`>= 1024px`).
   - Los listados deben renderizar **tarjetas apiladas en móvil (`md:hidden`)** y **tablas Bento aireadas en escritorio (`hidden md:block`)**.
   - El Login debe encajar limpiamente en un solo viewport (`min-h-dvh`) sin scroll vertical innecesario.
4. **Navegación predecible**:
   - En formularios y vistas de detalle, colocar el botón `← Volver a <módulo>` arriba del título.
   - Al **volver**, **cancelar** o **guardar cambios** en una vista de **edición**, regresar siempre al listado principal del módulo (ej. `/drivers`, `/vehicles`, `/mobile-units`), nunca a vistas intermedias de revisión o fotos.
5. **Notificaciones Toast (Sonner)**:
   - Posición fija: `top-center`, diseño pill Bento, sin botón de cierre manual, desaparición automática (`3.2s`).
   - **No mostrar toasts innecesarios** para acciones obvias como inicio o cierre de sesión (`Sesión iniciada correctamente`, `Sesión cerrada`).

---

## 3. Arquitectura Atomic UI y Componentes Obligatorios

La capa de interfaz vive en `src/ui/` siguiendo **Atomic Design**, separada de la lógica de negocio por dominio en `src/features/<modulo>/`:

- **`src/ui/atoms/`**: `Button`, `Badge`, `Input`, `Card`, `Avatar`, `UnitBadge`, `AccentPill`, `BrandMark`, `CountryFlagSvg`, `Select` (legacy).
- **`src/ui/molecules/`**: `PhoneInput`, `DropdownSelect`, `DatePicker`, `AsyncCombobox`, `ImageDropzone`, `ThemeToggleButton`, `BackLink`, `FilterPills`, `KpiStatCard`.
- **`src/ui/organisms/`**: `Modal`, `CursorPaginationBar`, `FormSection`.
- **`src/ui/templates/`**: `AdminShell`, `ListPageTemplate`, `FormPageTemplate`, `DetailPageTemplate`.

Importar siempre desde `src/ui` (`import { Button, DropdownSelect, ... } from '../../../ui';`):

- **Selectores (`DropdownSelect`)**: prohibido usar `<select>` HTML nativo en formularios o filtros nuevos/renovados. Usar `DropdownSelect` con búsqueda opcional y estilo Bento.
- **Calendarios (`DatePicker`)**: prohibido usar `<input type="date">` nativo. Usar `DatePicker` con navegación rápida por mes/año y soporte Claro/Oscuro.
- **Teléfonos (`PhoneInput`)**: siempre separar el código de país (enum `PhoneCountryCode`, Bolivia `+591` por defecto, más Argentina, Brasil, Perú y Colombia) del número de dígitos, con **banderas SVG vectoriales** (`CountryFlagSvg`). Nunca mezclar código y número en un solo input libre.
- **Iconos y SVGs**: usar `lucide-react` o SVGs vectoriales propios (`BrandMark`). **Nunca usar emojis como iconos de interfaz**.
- **Placeholders seguros**: jamás colocar credenciales reales ni correos/teléfonos de seed (`admin@taxiapp.bo`, `70000000`) en placeholders; usar ejemplos ficticios (`usuario@ejemplo.com`, `71234567`).

---

## 4. Reglas de Negocio e Integración con Backend

- **Fuente de verdad del backend**: antes de crear o modificar cualquier pantalla, consultar siempre la documentación oficial en `../backend/docs/` (`auth.md`, `branches.md`, `drivers.md`, `mobile-units.md`, `partners.md`, `uploads.md`, `users.md`, `vehicles.md`, `health-catalogs.md`).
- **Alta de cuentas sin contraseña**: al crear conductores o administradores de sucursal **nunca pedir ni enviar contraseña**. El correo electrónico es obligatorio y el backend genera y envía una contraseña temporal automáticamente.
- **Sucursal automática en formularios**: en formularios de creación de entidades operativas (conductores, vehículos, móviles) no mostrar el selector de sucursal; enviar silenciosamente la sucursal enfocada (o la primera activa) cuando el usuario es `ADMIN` global.
- **Catálogos al vuelo (`+`)**: en lugar de botones/modales generales en los listados, ofrecer alta rápida con `+` junto a cada selector (Marca/Modelo inline en Vehículos; modales separados para Grupo y Tipo de móvil en Móviles) **preseleccionando automáticamente** el elemento recién creado.
- **Flujos de carga con validación previa**: cuando una acción requiera múltiples archivos (ej. fotos anverso y reverso del CI), permitir precarga con previsualización local y habilitar el botón de envío solo cuando estén completas.

---

## 5. Protocolo de Historia de Usuario (HU) para el Backend

Si durante el desarrollo o rediseño del frontend se descubre una **funcionalidad muy necesaria, un dato faltante o una mejora de API** que el backend todavía no soporta:

1. **No improvisar soluciones frágiles** ni mostrar avisos técnicos al usuario final.
2. **Crear un documento Markdown** en `docs/hu-backend/<slug-descriptivo>.md` listo para entregar al equipo de backend, usando estrictamente esta estructura:

```markdown
# HU: <Título claro y corto de la funcionalidad>

## Historia de Usuario
**Yo como** <rol: Administrador global / Administrador de sucursal / etc.>  
**Quiero** <acción o capacidad concreta>  
**Para** <beneficio operativo claro>.

## Contexto en el Frontend
- Pantalla / Módulo afectado: `<ruta o componente>`
- Motivo por el cual es necesario: <explicación breve>

## Contrato Propuesto de API

- **Método y ruta:** `<GET | POST | PATCH | DELETE> /api/v1/<recurso>`
- **Roles permitidos:** `<ADMIN | BRANCH_ADMIN | ...>`
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: application/json` *(si aplica)*

### Query Params / Path Params *(si aplica)*
- `<param>` (`tipo`, requerido/opcional): descripción.

### Request Body *(si aplica)*
```json
{
  "campo": "valor"
}
```

### Respuesta Esperada (`200 OK` / `201 Created`)
```json
{
  "data": {}
}
```

### Errores Esperados
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `VALIDATION_ERROR` | ... |
| `401` | `UNAUTHORIZED` | Token faltante o inválido. |
| `403` | `FORBIDDEN` | Rol o alcance de sucursal no permitido. |
| `404` | `NOT_FOUND` | ... |
| `409` | `CONFLICT` | ... |

## Criterios de Aceptación
- [ ] Criterio verificable 1
- [ ] Criterio verificable 2
```

---

## 6. Estándares Web Modernos y Soporte de Navegadores

- **Política de navegadores:** Objetivo **Baseline Widely Available** por defecto; se permiten capacidades **Baseline Newly Available** (como `popover="manual"`, `scrollbar-width`/`scrollbar-color` o `closedby`) **siempre** con detección de características y degradación elegante sin dependencias externas pesadas.
- **Modales y overlays:** `Modal` usa `<dialog>` nativo (`showModal()`, `::backdrop`, `overscroll-behavior: contain`, `closedby="any"` + fallback de puntero). No usar `body.style.overflow = 'hidden'` ni focus traps manuales. Los popovers (`DatePicker`, `DropdownSelect`, `PhoneInput`) se promueven al top-layer con `popover="manual"` (con fallback al `<dialog>` padre o `document.body`).
- **Accesibilidad y teclado:**
  - Enlace `Saltar al contenido principal` en `AdminShell` apuntando a `<main id="main-content">`.
  - Todas las tablas de datos deben llevar `<caption className="sr-only">` y `scope="col"` en sus `<th>`.
  - Las barras de búsqueda y filtrado deben envolverse en `<search>`.
  - Todo control personalizado con lista (`DropdownSelect`) soporta navegación por flechas (`ArrowUp`/`ArrowDown`, `Home`/`End`, `Enter`, `Escape`) y `aria-activedescendant`.
  - Mantener `:focus-visible` y respaldo `outline` en `@media (forced-colors: active)`.
- **Formularios móviles y entrada de texto:**
  - Usar `text-base sm:text-[14px]` (≥ 16px en móvil) en inputs y buscadores para evitar zoom automático en Safari iOS.
  - Declarar `autoComplete` apropiado (`given-name`, `family-name`, `email`, `street-address`, `current-password`, `new-password`, `one-time-code`) y `autoCorrect="off"` / `spellCheck={false}` en correos, placas y buscadores.
  - Cualquier handler `onKeyDown` que intercepte `Enter` en un `<input>` o `<textarea>` debe verificar `e.nativeEvent.isComposing || e.keyCode === 229`.
- **Scrollbars y fuentes:** Usar `scrollbar-width` y `scrollbar-color` estándar (con `::-webkit-scrollbar` dentro de `@supports not (scrollbar-color: auto)`) y cargar únicamente la familia tipográfica en uso (`Sora`).

---

## 7. Checklist Obligatorio antes de Entregar Cambios

- [ ] `npx tsc -b` pasa sin errores de TypeScript.
- [ ] `npx vite build` compila limpio.
- [ ] Revisión visual en **modo claro y modo oscuro** (preferentemente con Playwright) comprobando contraste, alineación, textos sin tecnicismos y diseño responsivo.
