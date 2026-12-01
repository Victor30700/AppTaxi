# Mejora Futura: Worker Efímero OCR (CI Boliviano y Placas de Vehículos)

## Objetivo
Automatizar la verificación de imágenes subidas al sistema usando un único **worker Python efímero** de mínimo consumo de recursos:
1. **CI de conductores (`ci-front` y `ci-back`):** extraer número de CI, complemento, expedido y **fecha de vencimiento**, comparándolos con `driver_profiles`.
2. **Fotos de vehículos:** detectar y extraer el **número de placa** desde la foto del auto y confirmar que coincide con la placa registrada en el vehículo.

---

## Arquitectura de bajo consumo (Scale-to-Zero, sin API 24/7)

Para evitar mantener una API en Python consumiendo RAM permanentemente:

1. **Despertador liviano (sin cargar IA):**
   - Un `cron` / `systemd timer` del sistema operativo (~0 MB en reposo) o un script mínimo (~15–20 MB) despierta cada *N* minutos (ej. cada 2 horas).
   - Consulta la cola de pendientes (tabla/campos en PostgreSQL o cola en Redis) **sin importar librerías de OCR ni cargar modelos**.
   - **Si no hay trabajos pendientes:** termina inmediatamente.
2. **Subproceso efímero por lote:**
   - **Si hay 1 o más pendientes (CIs y/o fotos de vehículos):** lanza un subproceso Python que carga el modelo (`PaddleOCR` open-source) **una sola vez**, procesa **todo el lote** pendiente, guarda los resultados en PostgreSQL y sale (`exit 0`).
   - Al terminar el subproceso, el sistema operativo libera el **100% de la RAM al instante** (evitando la retención de memoria de Python/C++).

---

## Reglas de verificación (Automático + Respaldo Manual)

### 1. CI de Conductores
- **Coincide `ciNumber` (+ complemento/expedido) + fecha de vencimiento vigente + lectura clara:**
  - Actualiza `verification_status = 'APPROVED'` y guarda `ci_expires_at` (para alertas de vencimiento).
- **Foto borrosa, reflejo, CI vencido o datos no coinciden:**
  - Mantiene `verification_status = 'PENDING'` y escribe el motivo en `verification_notes` para revisión manual vía `PATCH /api/v1/drivers/:id/verify`.

### 2. Placa de Vehículos
- **Placa extraída coincide con la placa registrada** (normalizada en mayúsculas, sin espacios ni guiones):
  - Marca el vehículo como verificado (`plate_verification_status = 'APPROVED'`).
- **Placa ilegible o distinta a la registrada:**
  - Deja estado `PENDING` / `REJECTED` con el texto detectado en notas para confirmación manual del administrador.

---

## Encaje en el backend (4 capas)
- **Cola / Estado en BD:** el backend NestJS solo guarda las fotos en Supabase Storage y deja el registro en estado `PENDING` (o encola el job en Redis/tabla `verification_jobs`); no ejecuta OCR ni carga modelos en Node.js.
- **Migración futura sugerida:**
  - `driver_profiles.ci_expires_at DATE NULL`
  - Campos de verificación de placa en la tabla `vehicles` (cuando se cree el módulo de Flota).
- **Alternativa sin consumo local de RAM:** si el volumen de altas es bajo, el mismo flujo en cola puede conectarse a un modelo de Visión por API (ej. Gemini Flash Vision) mediante el puerto `DocumentVerificationPort`.
