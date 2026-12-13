from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import Callable

from src.application.verify_driver_ci_use_case import VerifyDriverCiUseCase
from src.application.verify_plate_use_case import VerifyPlateUseCase
from src.domain.models import VerificationDecision
from src.domain.ports import (
    ImageDownloaderPort,
    ObjectDetectorPort,
    OcrEnginePort,
    QrReaderPort,
    VerificationBackendPort,
)
from src.infrastructure.http.http_backend_adapter import StaleVerificationError

logger = logging.getLogger(__name__)


@dataclass
class BatchExecutionSummary:
    plates_processed: int = 0
    plates_approved: int = 0
    plates_rejected: int = 0
    drivers_processed: int = 0
    drivers_approved: int = 0
    drivers_rejected: int = 0
    skipped_stale: int = 0
    errors: int = 0


class ProcessVerificationBatchUseCase:
    """
    Orquestador efímero Scale-to-Zero:
    - Consulta primero al backend si existen pendientes (sin cargar modelos IA).
    - Si no hay pendientes, termina de inmediato (0 carga de YOLO/RapidOCR).
    - Si hay pendientes, carga los modelos UNA sola vez y procesa en lotes de `batch_limit`
      hasta vaciar la cola (o alcanzar `max_batches_per_run`).
    """

    def __init__(
        self,
        backend: VerificationBackendPort,
        downloader: ImageDownloaderPort,
        plate_detector_factory: Callable[[], ObjectDetectorPort],
        ocr_engine_factory: Callable[[], OcrEnginePort],
        qr_reader_factory: Callable[[], QrReaderPort],
        batch_limit: int = 15,
        max_batches_per_run: int = 50,
        plate_confidence_threshold: float = 0.25,
        ocr_min_confidence: float = 0.85,
        name_min_similarity: float = 0.78,
    ) -> None:
        self._backend = backend
        self._downloader = downloader
        self._plate_detector_factory = plate_detector_factory
        self._ocr_engine_factory = ocr_engine_factory
        self._qr_reader_factory = qr_reader_factory
        self._batch_limit = batch_limit
        self._max_batches = max_batches_per_run
        self._plate_conf = plate_confidence_threshold
        self._ocr_min_conf = ocr_min_confidence
        self._name_min_sim = name_min_similarity

    def execute(self) -> BatchExecutionSummary:
        summary = BatchExecutionSummary()

        # 1. Revisión liviana inicial (sin cargar modelos en RAM)
        pending_plates = self._backend.fetch_pending_plates(self._batch_limit)
        pending_drivers = self._backend.fetch_pending_drivers(self._batch_limit)

        if not pending_plates and not pending_drivers:
            logger.info("No hay verificaciones pendientes. Finalizando sin cargar modelos.")
            return summary

        # 2. Carga perezosa (solo lo que realmente se necesita en esta corrida)
        logger.info(
            "Pendientes detectados (placas=%d, conductores=%d). Cargando RapidOCR...",
            len(pending_plates),
            len(pending_drivers),
        )
        ocr_engine = self._ocr_engine_factory()
        plate_use_case: VerifyPlateUseCase | None = None
        driver_use_case: VerifyDriverCiUseCase | None = None

        # 3. Procesar lotes de placas hasta vaciar
        batches_run = 0
        seen_plate_ids: set[str] = set()
        while pending_plates and batches_run < self._max_batches:
            if plate_use_case is None:
                logger.info("Cargando modelo YOLO de placas (CPU)...")
                plate_detector = self._plate_detector_factory()
                plate_use_case = VerifyPlateUseCase(
                    detector=plate_detector,
                    ocr_engine=ocr_engine,
                    plate_confidence_threshold=self._plate_conf,
                    ocr_min_confidence=self._ocr_min_conf,
                )

            batches_run += 1
            batch_ids = [j.vehicle_id for j in pending_plates if j.vehicle_id not in seen_plate_ids]
            if not batch_ids:
                break

            for job in pending_plates:
                if job.vehicle_id in seen_plate_ids:
                    continue
                seen_plate_ids.add(job.vehicle_id)
                try:
                    image = self._downloader.download(job.plate_photo_url)
                    outcome = plate_use_case.verify_image(job, image)
                    self._backend.submit_plate_result(outcome)
                    summary.plates_processed += 1
                    if outcome.status == VerificationDecision.APPROVED:
                        summary.plates_approved += 1
                    else:
                        summary.plates_rejected += 1
                    logger.info(
                        "[PLACA] vehicle=%s status=%s detected=%s",
                        job.vehicle_id,
                        outcome.status.value,
                        outcome.detected_plate,
                    )
                except StaleVerificationError as exc:
                    summary.skipped_stale += 1
                    logger.info(
                        "[PLACA][OMITIDO] vehicle=%s — %s",
                        job.vehicle_id,
                        exc,
                    )
                except Exception as exc:
                    summary.errors += 1
                    logger.error(
                        "[PLACA] Error procesando vehicle=%s: %s",
                        job.vehicle_id,
                        exc,
                    )

            if len(pending_plates) < self._batch_limit:
                break
            pending_plates = self._backend.fetch_pending_plates(self._batch_limit)

        # 4. Procesar lotes de CIs hasta vaciar (sin YOLO, directo RapidOCR + QR)
        batches_run = 0
        seen_driver_ids: set[str] = set()
        while pending_drivers and batches_run < self._max_batches:
            if driver_use_case is None:
                qr_reader = self._qr_reader_factory()
                driver_use_case = VerifyDriverCiUseCase(
                    ocr_engine=ocr_engine,
                    qr_reader=qr_reader,
                    ocr_min_confidence=self._ocr_min_conf,
                    name_min_similarity=self._name_min_sim,
                )

            batches_run += 1
            batch_ids = [j.driver_id for j in pending_drivers if j.driver_id not in seen_driver_ids]
            if not batch_ids:
                break

            for job in pending_drivers:
                if job.driver_id in seen_driver_ids:
                    continue
                seen_driver_ids.add(job.driver_id)
                try:
                    front_img = self._downloader.download(job.ci_front_url)
                    back_img = self._downloader.download(job.ci_back_url)
                    outcome = driver_use_case.verify_images(job, front_img, back_img)
                    self._backend.submit_driver_result(outcome)
                    summary.drivers_processed += 1
                    if outcome.status == VerificationDecision.APPROVED:
                        summary.drivers_approved += 1
                    else:
                        summary.drivers_rejected += 1
                    logger.info(
                        "[CI] driver=%s status=%s format=%s ci=%s",
                        job.driver_id,
                        outcome.status.value,
                        outcome.ci_format,
                        outcome.detected_ci_number,
                    )
                except StaleVerificationError as exc:
                    summary.skipped_stale += 1
                    logger.info(
                        "[CI][OMITIDO] driver=%s — %s",
                        job.driver_id,
                        exc,
                    )
                except Exception as exc:
                    summary.errors += 1
                    logger.error(
                        "[CI] Error procesando driver=%s: %s",
                        job.driver_id,
                        exc,
                    )

            if len(pending_drivers) < self._batch_limit:
                break
            pending_drivers = self._backend.fetch_pending_drivers(self._batch_limit)

        return summary
