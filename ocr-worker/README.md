# AppTaxi — OCR Worker

Worker efímero en Python (CPU-only, arquitectura hexagonal) que verifica automáticamente **placas vehiculares bolivianas** y **Cédulas de Identidad (CI)** (formato antiguo y biométrico SEGIP) consultando al backend NestJS.

- **Placas:** `YOLOv8n` (`models/license-plate/best.pt`, ~6 MB, incluido en el repo) + `RapidOCR` (PP-OCRv6 sobre ONNX Runtime).
- **CI boliviano:** `RapidOCR` directo (sin YOLO) + OpenCV QR + parser MRZ/etiquetas.
- **Scale-to-Zero:** solo carga los modelos en memoria si el backend devuelve registros pendientes; al terminar el lote libera el 100% de la RAM.

Para detalle de arquitectura, reglas de negocio y casos de borde, ver [docs/PRD.md](docs/PRD.md).

---

## Requisitos previos

- **Python 3.12+** (64-bit)
- **Backend (`@taxiapp/backend`)** levantado y accesible
- El modelo de placas ya viene versionado en `models/license-plate/best.pt` (no requiere descarga manual)

---

## Instalación (entorno virtual aislado)

> Todo se instala dentro de `ocr-worker/.venv` sin afectar Python global.

### Windows (CMD)

```cmd
cd ocr-worker
python -m venv .venv
.venv\Scripts\pip.exe install --index-url https://download.pytorch.org/whl/cpu torch torchvision
.venv\Scripts\pip.exe install -r requirements.txt
copy .env.example .env
```

### Linux / macOS / VPS

```bash
cd ocr-worker
python3 -m venv .venv
.venv/bin/pip install --index-url https://download.pytorch.org/whl/cpu torch torchvision
.venv/bin/pip install -r requirements.txt
cp .env.example .env
```

---

## Variables de entorno (`.env`)

Edita `ocr-worker/.env` (copiado desde [.env.example](.env.example)):

| Variable | Por defecto | Descripción |
| :--- | :--- | :--- |
| `BACKEND_URL` | `http://localhost:3000/api/v1` | URL base del backend (incluye `/api/v1`, sin `/` final). |
| `WORKER_API_KEY` | *(obligatorio)* | Clave compartida. **Debe ser idéntica** a `OCR_WORKER_API_KEY` en `backend/.env`. |
| `OCR_RUN_MODE` | `once` | `once` (un ciclo y sale, 0 MB RAM en reposo con `cron`) o `loop` (bucle liviano ~20–30 MB en reposo). |
| `OCR_POLL_INTERVAL_SECONDS` | `300` | Intervalo en segundos entre ciclos en modo `loop` (mínimo `10`). |
| `OCR_BATCH_LIMIT` | `15` | Máximo de registros por lote pedido al backend (`1`–`50`). |
| `OCR_MAX_BATCHES_PER_RUN` | `50` | Tope de lotes por corrida para evitar bucles infinitos. |
| `PLATE_MODEL_PATH` | `models/license-plate/best.pt` | Ruta al modelo YOLOv8n de detección de placas. |
| `PLATE_CONFIDENCE_THRESHOLD` | `0.25` | Confianza mínima de YOLO para aceptar una placa (`0.0`–`1.0`). |
| `OCR_MIN_CONFIDENCE` | `0.85` | Confianza mínima de RapidOCR para aprobar automáticamente (`0.0`–`1.0`). |
| `NAME_MIN_SIMILARITY` | `0.78` | Similitud mínima de nombre/apellido del CI vs. BD (`0.0`–`1.0`). |
| `REQUEST_TIMEOUT_SECONDS` | `30` | Timeout HTTP (segundos) hacia el backend y descarga de imágenes. |

---

## Endpoints del backend que consume

Todas las peticiones envían el header `X-Worker-Api-Key: <WORKER_API_KEY>`.

| Método | Endpoint | Propósito |
| :--- | :--- | :--- |
| `GET` | `/internal/verifications/plates/pending?limit=<N>` | Obtiene lote de vehículos en `PENDING` con foto `PLATE` activa, URL firmada y `snapshotHash`. |
| `GET` | `/internal/verifications/drivers/pending?limit=<N>` | Obtiene lote de conductores en `PENDING` con ambas fotos (`ci_front` y `ci_back`), URLs firmadas y `snapshotHash`. |
| `POST` | `/internal/verifications/plates/:vehicleId/result` | Reporta `APPROVED` o `REJECTED` (con `notes` y `snapshotHash`). El backend responde `409 Conflict` si el registro cambió mientras se procesaba. |
| `POST` | `/internal/verifications/drivers/:driverId/result` | Reporta `APPROVED` o `REJECTED` (con `notes`, `ciExpiresAt` y `snapshotHash`). Responde `409 Conflict` si hubo edición concurrente. |

---

## Cómo levantar el worker

### Windows (CMD)

```cmd
cd ocr-worker
set PYTHONIOENCODING=utf-8

:: Según OCR_RUN_MODE del .env
.venv\Scripts\python.exe src\cli\run_worker.py

:: Forzar un solo ciclo (ignora OCR_RUN_MODE)
.venv\Scripts\python.exe src\cli\run_worker.py --once

:: Forzar modo bucle continuo
.venv\Scripts\python.exe src\cli\run_worker.py --loop
```

### Linux / VPS

```bash
cd ocr-worker
.venv/bin/python src/cli/run_worker.py          # según .env
.venv/bin/python src/cli/run_worker.py --once   # ideal para cron / systemd timer
.venv/bin/python src/cli/run_worker.py --loop   # modo bucle continuo
```

### Ejemplo de `cron` en VPS (cada 5 minutos, 0 MB RAM en reposo)

```cron
*/5 * * * * cd /ruta/a/AppTaxi/ocr-worker && .venv/bin/python src/cli/run_worker.py --once >> /var/log/apptaxi-ocr.log 2>&1
```

---

## Tests unitarios

```cmd
:: Windows (CMD)
cd ocr-worker
.venv\Scripts\python.exe -m unittest discover -s tests -v
```

```bash
# Linux / macOS
cd ocr-worker
.venv/bin/python -m unittest discover -s tests -v
```
