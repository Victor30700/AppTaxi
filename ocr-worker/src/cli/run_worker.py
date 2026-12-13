from __future__ import annotations

import logging
import subprocess
import sys
import time
from pathlib import Path

WORKER_ROOT = Path(__file__).resolve().parents[2]
if str(WORKER_ROOT) not in sys.path:
    sys.path.insert(0, str(WORKER_ROOT))

from src.application.process_verification_batch_use_case import (
    ProcessVerificationBatchUseCase,
)
from src.config import WorkerConfig
from src.infrastructure.http.http_backend_adapter import (
    BackendRequestError,
    HttpBackendAdapter,
)


def _run_once(config: WorkerConfig, logger: logging.Logger) -> int:
    """
    Ejecución efímera (Scale-to-Zero):
    - Solo importa `requests` al arrancar (~20 MB RAM).
    - Consulta al backend si hay pendientes.
    - SOLO si existen pendientes importa y carga RapidOCR y/o YOLO (PyTorch) en memoria.
    - Al terminar el proceso, el SO libera el 100% de la RAM.
    """
    backend_adapter = HttpBackendAdapter(
        backend_url=config.backend_url,
        api_key=config.worker_api_key,
        timeout_seconds=config.request_timeout_seconds,
    )

    def load_plate_detector():
        from src.infrastructure.detection.yolo_detector_adapter import (
            YoloDetectorAdapter,
        )

        return YoloDetectorAdapter(config.plate_model_path, device="cpu")

    def load_ocr_engine():
        from src.infrastructure.ocr.rapidocr_adapter import RapidOcrAdapter

        return RapidOcrAdapter()

    def load_qr_reader():
        from src.infrastructure.qr.opencv_qr_adapter import OpenCvQrAdapter

        return OpenCvQrAdapter()

    use_case = ProcessVerificationBatchUseCase(
        backend=backend_adapter,
        downloader=backend_adapter,
        plate_detector_factory=load_plate_detector,
        ocr_engine_factory=load_ocr_engine,
        qr_reader_factory=load_qr_reader,
        batch_limit=config.batch_limit,
        max_batches_per_run=config.max_batches_per_run,
        plate_confidence_threshold=config.plate_confidence_threshold,
        ocr_min_confidence=config.ocr_min_confidence,
        name_min_similarity=config.name_min_similarity,
    )

    try:
        summary = use_case.execute()
    except BackendRequestError as exc:
        logger.warning("%s Se reintentará en el próximo ciclo.", exc)
        return 0
    except Exception as exc:
        logger.error("Error inesperado en el ciclo del worker: %s", exc)
        return 0  # Sale limpio para reintentar en el siguiente ciclo

    logger.info(
        "Ciclo finalizado — Placas: %d (aprobadas=%d, rechazadas=%d) | "
        "CI: %d (aprobados=%d, rechazados=%d) | Omitidos por cambio concurrente: %d | Errores: %d",
        summary.plates_processed,
        summary.plates_approved,
        summary.plates_rejected,
        summary.drivers_processed,
        summary.drivers_approved,
        summary.drivers_rejected,
        summary.skipped_stale,
        summary.errors,
    )
    return 0


def _run_loop(config: WorkerConfig, logger: logging.Logger) -> int:
    """
    Modo despertador liviano (~15-20 MB RAM en reposo):
    Cada `OCR_POLL_INTERVAL_SECONDS` segundos lanza `--once` en un subproceso efímero.
    Cuando el subproceso termina, el SO libera el 100% de la RAM usada por YOLO/RapidOCR.
    """
    logger.info(
        "Iniciando worker en modo bucle efímero (intervalo=%d s, lote=%d). "
        "Presiona Ctrl+C para detener.",
        config.poll_interval_seconds,
        config.batch_limit,
    )
    script_path = Path(__file__).resolve()
    try:
        while True:
            subprocess.run(
                [sys.executable, str(script_path), "--once"],
                check=False,
            )
            time.sleep(config.poll_interval_seconds)
    except KeyboardInterrupt:
        logger.info("Worker detenido por el usuario.")
    return 0


def main() -> int:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )
    logger = logging.getLogger("ocr-worker")

    config = WorkerConfig.from_env()
    if not config.worker_api_key:
        logger.error("Falta WORKER_API_KEY en ocr-worker/.env o variables de entorno.")
        return 1

    force_once = "--once" in sys.argv
    if force_once or config.run_mode != "loop":
        return _run_once(config, logger)

    return _run_loop(config, logger)


if __name__ == "__main__":
    raise SystemExit(main())
