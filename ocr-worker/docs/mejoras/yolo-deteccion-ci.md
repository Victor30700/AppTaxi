# Mejora Futura: Detector YOLO Propio para CI Boliviano y Optimización ONNX

> **Módulo:** `ocr-worker`  
> **Prioridad:** Media (post-v1, basada en métricas reales de producción)

---

## 1. Contexto

En la **v1** de `ocr-worker`, la lectura de Cédulas de Identidad bolivianas se realiza directamente con **RapidOCR (PP-OCRv6)** sobre la imagen completa, sin una etapa previa de detección YOLO. En pruebas controladas esto ofrece una precisión excelente (>96–100%) en ambos formatos (CI antiguo y CI biométrico nuevo).

Sin embargo, en operación real con fotos tomadas por conductores desde celulares pueden aparecer escenarios más complejos:
- Carnets fotografiados desde lejos sobre una mesa, volante o cama (mucho fondo con texto distractor).
- Carnets rotados (90°/180°) o con perspectiva inclinada.
- Múltiples documentos en la misma toma o dedos tapando parcialmente un borde.

---

## 2. Mejora Propuesta A: Entrenar un YOLO específico para CI Boliviano

Entrenar un modelo ligero **YOLOv8n / YOLO11n** (o YOLO-OBB para cajas rotadas) en Google Colab (GPU T4 gratuita) con un dataset propio/anónimo de CI bolivianos (formato antiguo + formato biométrico nuevo) con las siguientes clases:

| Clase | Propósito |
|---|---|
| `ci_card` | Detectar el contorno completo del carnet para recortarlo del fondo y corregir inclinación/rotación antes de pasarlo a RapidOCR. |
| `ci_mrz` | Aislar la zona MRZ del reverso (CI biométrico) para lectura de alta precisión. |
| `ci_qr` | Aislar el código QR del reverso para decodificación rápida incluso en fotos de baja resolución. |
| `ci_face` | (Opcional) Verificar que la foto contiene un rostro real y detectar si subieron el anverso o el reverso. |

### Encaje en la arquitectura hexagonal
No requiere cambiar el dominio ni el pipeline principal: bastará con inyectar un `YoloDetectorAdapter(models/id-card-bo/best.pt)` opcional dentro de `VerifyCiUseCase` antes de llamar a `OcrEnginePort`.

---

## 3. Mejora Propuesta B: Exportar YOLO `.pt` a `.onnx` para Producción en VPS

Actualmente `ultralytics` requiere `torch` (~250 MB+ en CPU) para cargar archivos `.pt`. Una vez estabilizado el modelo de placas (y el futuro modelo de CI):

1. Exportar `best.pt` → `best.onnx` (`yolo export model=best.pt format=onnx imgsz=640`).
2. Implementar `OnnxYoloDetectorAdapter` usando el mismo `onnxruntime` que ya utiliza `RapidOCR`.
3. **Beneficio:** se elimina `torch` y `ultralytics` del contenedor de producción en el VPS, reduciendo la imagen Docker en **>1 GB** y acelerando el arranque en frío (*cold start*) a menos de 1 segundo.

---

## 4. Mejora Propuesta C: Fallback a VLM (Qwen2.5-VL o Gemini Vision)

Si en producción un porcentaje relevante de fotos queda en `PENDING` por reflejos fuertes en el laminado o baja iluminación, se puede añadir un segundo nivel de respaldo detrás de `OcrEnginePort` que envíe **únicamente los casos ambiguos** a un modelo de visión (local vía Ollama con `Qwen2.5-VL` o por API con Gemini Flash).
