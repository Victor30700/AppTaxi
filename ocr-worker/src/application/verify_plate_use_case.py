from __future__ import annotations

import numpy as np

from src.domain.models import (
    BoundingBox,
    PendingPlateJob,
    PlateVerificationOutcome,
    VerificationDecision,
)
from src.domain.parsers.bolivia_plate_parser import (
    extract_bolivian_plate,
    normalize_plate,
)
from src.domain.ports import ObjectDetectorPort, OcrEnginePort


class VerifyPlateUseCase:
    """Verifica la foto de placa de un vehículo (YOLO + RapidOCR + reglas Bolivia)."""

    def __init__(
        self,
        detector: ObjectDetectorPort,
        ocr_engine: OcrEnginePort,
        plate_confidence_threshold: float = 0.25,
        ocr_min_confidence: float = 0.85,
    ) -> None:
        self._detector = detector
        self._ocr_engine = ocr_engine
        self._plate_conf = plate_confidence_threshold
        self._ocr_min_conf = ocr_min_confidence

    def verify_image(
        self, job: PendingPlateJob, image: np.ndarray
    ) -> PlateVerificationOutcome:
        expected_norm = normalize_plate(job.expected_plate)
        height, width = image.shape[:2]

        detections, _ = self._detector.detect(
            image, confidence_threshold=self._plate_conf
        )
        if not detections:
            return PlateVerificationOutcome(
                vehicle_id=job.vehicle_id,
                status=VerificationDecision.REJECTED,
                notes=(
                    "No se logró detectar la placa en la fotografía; por favor vuelva "
                    "a tomar una foto más clara, centrada y con buena iluminación."
                ),
                detected_plate=None,
                confidence=0.0,
                snapshot_hash=job.snapshot_hash,
            )

        # Evaluar la detección con mayor confianza (y si falla, probar siguientes)
        best_parsed = None
        for det in detections[:3]:
            crop = self._crop_with_padding(image, det.bbox, width, height, pad_ratio=0.04)
            ocr_result = self._ocr_engine.read(crop)
            parsed = extract_bolivian_plate(ocr_result)

            if parsed.normalized_plate == expected_norm and parsed.confidence >= self._ocr_min_conf:
                return PlateVerificationOutcome(
                    vehicle_id=job.vehicle_id,
                    status=VerificationDecision.APPROVED,
                    notes=(
                        f"Placa verificada automáticamente ({parsed.normalized_plate}, "
                        f"confianza {parsed.confidence:.0%})."
                    ),
                    detected_plate=parsed.normalized_plate,
                    confidence=parsed.confidence,
                    snapshot_hash=job.snapshot_hash,
                )

            if best_parsed is None or (
                parsed.normalized_plate is not None
                and parsed.confidence > best_parsed.confidence
            ):
                best_parsed = parsed

        if best_parsed is None or not best_parsed.normalized_plate:
            return PlateVerificationOutcome(
                vehicle_id=job.vehicle_id,
                status=VerificationDecision.REJECTED,
                notes=(
                    "La foto de la placa no está lo suficientemente clara para leer "
                    "los caracteres; por favor vuelva a tomar una foto más nítida y sin reflejos."
                ),
                detected_plate=None,
                confidence=0.0,
                snapshot_hash=job.snapshot_hash,
            )

        reasons: list[str] = []
        if best_parsed.normalized_plate != expected_norm:
            reasons.append(
                f"La placa detectada ({best_parsed.normalized_plate}) no coincide con la registrada ({expected_norm})."
            )
        if best_parsed.confidence < self._ocr_min_conf:
            reasons.append(
                f"La foto de la placa no tiene suficiente nitidez (confianza {best_parsed.confidence:.0%}); "
                "por favor vuelva a tomar una foto más clara."
            )

        return PlateVerificationOutcome(
            vehicle_id=job.vehicle_id,
            status=VerificationDecision.REJECTED,
            notes=" ".join(reasons),
            detected_plate=best_parsed.normalized_plate,
            confidence=best_parsed.confidence,
            snapshot_hash=job.snapshot_hash,
        )

    @staticmethod
    def _crop_with_padding(
        image: np.ndarray,
        bbox: BoundingBox,
        img_w: int,
        img_h: int,
        pad_ratio: float = 0.04,
    ) -> np.ndarray:
        pad_x = int(bbox.width * pad_ratio)
        pad_y = int(bbox.height * pad_ratio)
        x1 = max(0, bbox.x1 - pad_x)
        y1 = max(0, bbox.y1 - pad_y)
        x2 = min(img_w, bbox.x2 + pad_x)
        y2 = min(img_h, bbox.y2 + pad_y)
        return image[y1:y2, x1:x2]
