# PRD — Worker de Verificación Automática de Documentos (`ocr-worker`)

> **Proyecto:** AppTaxi (Bolivia)  
> **Módulo:** `ocr-worker` (Python 3.12+ / 3.14, CPU-only)  
> **Estado:** En diseño / Validación de modelos completada  
> **Arquitectura:** Hexagonal (Puertos y Adaptadores) + Pipeline (*Pipes & Filters*)

---

## 1. Objetivo

Automatizar la verificación de imágenes cargadas desde el panel administrativo y la app móvil de AppTaxi, reduciendo la carga manual de los administradores de sucursal sin introducir falsos rechazos:

1. **Placas de vehículos (`PLATE`):** localizar la placa dentro de la foto del vehículo, extraer el texto alfanumérico y confirmar que coincide con `vehicles.plate`.
2. **Cédula de Identidad Boliviana (`CI_FRONT` y `CI_BACK`):** leer tanto el **formato antiguo** (laminado/PVC con fecha en texto) como el **formato nuevo biométrico SEGIP** (con zona MRZ y QR), verificar número de CI, complemento, nombres/apellidos y fecha de vencimiento vigente contra `driver_profiles`.

---

## 2. Principios de Diseño y Seguridad Operativa

- **Asistencia inteligente, nunca rechazo ciego:**
  - Si la lectura es clara y todos los criterios coinciden → el registro pasa automáticamente a `APPROVED`.
  - Si la foto está borrosa, tiene reflejo, el documento está vencido o algún dato no coincide → **mantiene estado `PENDING`** y registra el motivo exacto en `verification_notes` para decisión rápida del administrador.
- **Ejecución 100% en CPU (sin GPU requerida en VPS):**
  - `YOLOv8n` (~6 MB) + `RapidOCR` (PP-OCRv6 sobre `ONNX Runtime`) corren en CPU con bajo consumo de RAM (~300–500 MB durante el procesamiento).
- **Aislamiento de dependencias:** entorno virtual local en `ocr-worker/.venv`, sin instalaciones globales.
- **Compatibilidad multi-formato (CI Bolivia):** el parser de dominio soporta explícitamente ambas generaciones activas en Bolivia.

---

## 3. Alcance Técnico (v1)

### 3.1 Pipeline de Placas de Vehículos
```text
Imagen (Supabase Storage)
  └─► 1. Detección YOLO (models/license-plate/best.pt — clase: license_plate)
        └─► 2. Recorte con margen (padding 4%)
              └─► 3. Lectura OCR (RapidOCR PP-OCRv6 / ONNX Runtime)
                    └─► 4. Normalización y validación de dominio (Bolivia)
                          - Mayúsculas, sin espacios ni guiones
                          - Descarta encabezado "BOLIVIA" u otros ruidos
                          - Patrón boliviano (ej. 3-4 dígitos + 3 letras: 6658CAR)
                          - Compara contra `vehicles.plate`
                                └─► 5. Resultado (APPROVED o PENDING + nota)
```

### 3.2 Pipeline de CI Boliviano (sin YOLO en v1)
En pruebas diagnósticas reales, **RapidOCR (PP-OCRv6) directo** sobre la imagen completa alcanzó >96–100% de confianza tanto en el CI biométrico nuevo como en el CI antiguo (incluyendo tildes y `Ñ`). Por ello, en v1 se prescinde de YOLO para CI:

```text
Imágenes ci-front + ci-back (Supabase Storage)
  └─► 1. Lectura OCR directa (RapidOCR PP-OCRv6) sobre anverso y reverso
  └─► 2. Lectura QR con OpenCV (opcional/complementaria en CI biométrico)
  └─► 3. Detección automática de formato y parseo de dominio (Bolivia):
        • Formato Nuevo (Biométrico SEGIP):
          - Anverso: N° CI (+ complemento), Nombres, Apellidos,
            Fecha Nacimiento / Emisión / Expiración (DD/MM/YYYY)
          - Reverso: Zona MRZ (ICAO TD1) para validación cruzada de
            apellidos/nombres, nacimiento y vencimiento
        • Formato Antiguo (Laminado / PVC):
          - Anverso: "No." + número CI, "de" + departamento,
            "Válida hasta el" + fecha en texto español (ej. "28 de Septiembre de 2026")
          - Reverso: "A:" + nombre completo, "Nacido el" + fecha
  └─► 4. Validación contra `driver_profiles`:
        - Encabezado válido ("ESTADO PLURINACIONAL DE BOLIVIA" / "CÉDULA DE IDENTIDAD")
        - Coincidencia exacta de `ci_number` (y `ci_complement` si existe)
        - Fecha de expiración vigente (`ci_expires_at > fecha_actual`)
        - Similitud de nombre completo (tolerante a tildes/espacios)
  └─► 5. Resultado (APPROVED + `ci_expires_at`, o PENDING + `verification_notes`)
```

---

## 4. Arquitectura del Worker (Hexagonal + Pipeline)

```text
ocr-worker/
├── docs/
│   ├── PRD.md
│   └── mejoras/
│       └── yolo-deteccion-ci.md
├── models/
│   └── license-plate/
│       └── best.pt                  # YOLOv8n detector de placas (ignorado en git)
├── samples/                         # Fotos de prueba locales (ignorado en git)
├── src/
│   ├── domain/                      # Núcleo puro (sin dependencias de ML/BD)
│   │   ├── models.py                # Dataclasses de entrada/salida y resultados
│   │   ├── ports.py                 # Protocols: ObjectDetectorPort, OcrEnginePort, QrReaderPort, StoragePort, BackendSyncPort
│   │   └── parsers/                 # Reglas puras de Bolivia (bolivia_plate_parser.py, bolivia_ci_parser.py)
│   ├── application/                 # Casos de uso / Pipelines
│   │   ├── verify_plate_use_case.py
│   │   ├── verify_ci_use_case.py
│   │   └── process_batch_use_case.py
│   ├── infrastructure/              # Adaptadores concretos intercambiables
│   │   ├── detection/               # YoloDetectorAdapter (.pt hoy / .onnx a futuro)
│   │   ├── ocr/                     # RapidOcrAdapter (ONNX Runtime)
│   │   ├── qr/                      # OpenCvQrAdapter
│   │   ├── storage/                 # Descarga de imágenes (Supabase Storage)
│   │   └── integration/             # Sincronización con Backend NestJS / PostgreSQL
│   └── cli/
│       ├── test_samples.py          # Diagnóstico local sobre samples/
│       └── run_worker.py            # Entrypoint de ejecución por lote
├── requirements.txt
└── .venv/                           # Entorno virtual local (ignorado en git)
```

---

## 5. Reglas de Aprobación y Notas de Revisión

| Caso | Condición | Acción |
|---|---|---|
| **Placa válida** | Placa detectada y normalizada == `vehicles.plate` y confianza OCR ≥ `0.85` | `plate_verification_status = 'APPROVED'` |
| **Placa no coincide / ilegible** | Sin detección YOLO, texto distinto o confianza < `0.85` | Marca `REJECTED` + nota detallada en español (ej. `"La placa detectada (6658CA8) no coincide con la registrada (6658CAR)."` o `"No se logró detectar la placa con claridad; por favor vuelva a tomar una foto más nítida."`) |
| **CI válido** | Ambas fotos (`ci-front` y `ci-back`) + es CI boliviano + `ci_number` (+ complemento) coincide + `ci_expires_at > hoy` + similitud de nombre ≥ `0.78` | `verification_status = 'APPROVED'` + guarda `ci_expires_at` |
| **CI vencido / discrepancias / borroso** | Falla uno o más criterios (se listan **todas** las discrepancias encontradas) | Marca `REJECTED` + nota detallada en español (ej. `"El carnet se encuentra vencido desde el 28/09/2025; El número de carnet detectado (9455725) no coincide con el registrado (9455720)."`) |

- **Reintento natural del usuario:** cuando el conductor o administrador sube una nueva foto de placa o carnet, el backend reinicia automáticamente el estado a `PENDING`, habilitándolo para el siguiente ciclo del worker.
- **Respaldo manual:** el administrador siempre puede aprobar o rechazar manualmente desde el panel si hubiera un falso negativo del OCR.
- **Auditoría en Kardex:** los cambios automáticos se registran en `vehicle_kardex` / `driver_kardex` con `recorded_by_user_id = NULL`, mostrándose como **`Worker Automático`** en las respuestas y reportes PDF.

---

## 6. Integración con el Backend NestJS (4 Endpoints Internos)

Autenticación: header `X-Worker-Api-Key` validado contra `OCR_WORKER_API_KEY` en el backend (sin JWT de usuario, sin credenciales de BD ni de Supabase en el worker).

| Método | Ruta | Propósito |
|---|---|---|
| `GET` | `/api/v1/internal/verifications/plates/pending?limit=15` | Devuelve lote de vehículos en `PENDING` con foto `PLATE` vigente y URL firmada temporal. |
| `GET` | `/api/v1/internal/verifications/drivers/pending?limit=15` | Devuelve lote de conductores en `PENDING` que tengan **ambas fotos** (`ci_front` y `ci_back`) con URLs firmadas temporales. |
| `POST` | `/api/v1/internal/verifications/plates/:vehicleId/result` | Registra `APPROVED` o `REJECTED`, notas detalladas y entrada automática en `vehicle_kardex`. |
| `POST` | `/api/v1/internal/verifications/drivers/:driverId/result` | Registra `APPROVED` o `REJECTED`, `ciExpiresAt`, notas detalladas y entrada automática en `driver_kardex`. |

### Control de Concurrencia Optimista (Mitigación de *Race Conditions*)
- Cada `GET /pending` incluye una huella `snapshotHash` (SHA-256 corto) calculada sobre los datos y fotos vigentes (`plate | platePhotoId` en placas; `ciNumber | ciComplement | firstName | lastName | ciFrontPath | ciBackPath` en conductores).
- El worker reenvía `snapshotHash` en `POST .../result`.
- Antes de guardar, el backend verifica que el registro siga en `PENDING` y que su `snapshotHash` actual coincida. Si cambió un dato/foto o un admin ya lo verificó manualmente, el backend descarta el resultado y responde **`HTTP 409 Conflict`**. El worker lo registra como `[OMITIDO]` sin error y el registro actualizado se reevalúa en el siguiente ciclo.

### Flujo de Ejecución Efímero (Scale-to-Zero)
1. Un `cron` / `systemd timer` despierta `run_worker.py` cada 1–5 minutos.
2. El worker consulta primero si hay pendientes (`plates/pending` y `drivers/pending` con `limit = OCR_BATCH_LIMIT`, por defecto `15`, configurable vía `.env`).
3. **Si no hay pendientes:** sale inmediatamente (`exit 0`) **sin cargar YOLO ni RapidOCR** (~20 MB RAM).
4. **Si hay pendientes:** carga YOLO (solo placas; `models/id-card/best.pt` se conserva en disco sin cargarse) y RapidOCR **una sola vez**, procesa en lotes de `OCR_BATCH_LIMIT` hasta vaciar los pendientes, reporta cada resultado al backend y termina (`exit 0`), liberando el 100% de la RAM.

---

## 7. Criterios de Aceptación (v1)

1. El worker corre 100% en CPU desde `ocr-worker/.venv` sin requerir GPU ni instalaciones globales.
2. Reconoce placas bolivianas (blancas y rojas de servicio público) filtrando encabezados como `"BOLIVIA"`.
3. Reconoce CI bolivianos tanto en **formato nuevo biométrico** (con soporte MRZ) como en **formato antiguo** (fechas en texto español), exigiendo anverso y reverso.
4. Al fallar una verificación marca `REJECTED` con todas las razones en español; al subir una nueva foto el backend vuelve el estado a `PENDING`.
5. `OCR_BATCH_LIMIT` es configurable (por defecto `15`).
6. Los cambios de estado quedan auditados en `vehicle_kardex` / `driver_kardex` bajo el actor **`Worker Automático`**.
