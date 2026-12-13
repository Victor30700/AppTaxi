from __future__ import annotations

from datetime import date

import numpy as np

from src.domain.models import (
    DriverCiVerificationOutcome,
    PendingDriverCiJob,
    VerificationDecision,
)
from src.domain.parsers.bolivia_ci_parser import (
    compute_name_similarity,
    parse_bolivian_ci,
    strip_accents_upper,
)
from src.domain.ports import OcrEnginePort, QrReaderPort


class VerifyDriverCiUseCase:
    """Verifica el anverso y reverso de un CI boliviano (antiguo o biométrico) con RapidOCR + QR."""

    def __init__(
        self,
        ocr_engine: OcrEnginePort,
        qr_reader: QrReaderPort,
        ocr_min_confidence: float = 0.85,
        name_min_similarity: float = 0.78,
    ) -> None:
        self._ocr_engine = ocr_engine
        self._qr_reader = qr_reader
        self._ocr_min_conf = ocr_min_confidence
        self._name_min_similarity = name_min_similarity

    def verify_images(
        self,
        job: PendingDriverCiJob,
        front_image: np.ndarray,
        back_image: np.ndarray,
        today: date | None = None,
    ) -> DriverCiVerificationOutcome:
        current_day = today or date.today()

        front_ocr = self._ocr_engine.read(front_image)
        back_ocr = self._ocr_engine.read(back_image)
        back_qr = self._qr_reader.decode(back_image)

        parsed = parse_bolivian_ci(front_ocr, back_ocr, back_qr=back_qr)

        # Si prácticamente no se leyó texto en alguna de las caras
        if len(front_ocr.lines) < 3 or len(back_ocr.lines) < 3:
            return DriverCiVerificationOutcome(
                driver_id=job.driver_id,
                status=VerificationDecision.REJECTED,
                notes=(
                    "Las fotografías del carnet (anverso y/o reverso) no están lo "
                    "suficientemente claras para leer los datos; por favor vuelva a "
                    "tomar ambas fotos con buena luz y sin reflejos."
                ),
                detected_ci_number=parsed.ci_number,
                detected_ci_complement=parsed.ci_complement,
                detected_full_name=parsed.full_name,
                ci_expires_at=parsed.expires_at,
                confidence=parsed.average_confidence,
                ci_format=parsed.format_type,
                snapshot_hash=job.snapshot_hash,
            )

        reasons: list[str] = []

        # 1. Confirmar que corresponde a una Cédula de Identidad de Bolivia
        if not parsed.is_bolivian_ci:
            reasons.append(
                "Las imágenes no corresponden claramente a una Cédula de Identidad de Bolivia."
            )

        # 2. Validar número de CI
        expected_ci = "".join(ch for ch in job.expected_ci_number if ch.isdigit())
        if not parsed.ci_number:
            reasons.append(
                "No se pudo leer con claridad el número de carnet en el anverso; "
                "por favor tome una foto más nítida."
            )
        elif parsed.ci_number != expected_ci:
            reasons.append(
                f"El número de carnet detectado ({parsed.ci_number}) no coincide "
                f"con el registrado ({expected_ci})."
            )

        # 3. Validar complemento (si está registrado o si se detectó en el carnet)
        expected_comp = (
            strip_accents_upper(job.expected_ci_complement).replace(" ", "")
            if job.expected_ci_complement
            else None
        )
        detected_comp = (
            strip_accents_upper(parsed.ci_complement).replace(" ", "")
            if parsed.ci_complement
            else None
        )
        if expected_comp != detected_comp:
            reasons.append(
                f"El complemento del carnet detectado ({detected_comp or 'ninguno'}) "
                f"no coincide con el registrado ({expected_comp or 'ninguno'})."
            )

        # 4. Validar nombre completo
        if not parsed.full_name:
            reasons.append(
                "No se pudo leer el nombre completo en el carnet; por favor tome una foto más clara."
            )
        else:
            similarity = compute_name_similarity(job.expected_full_name, parsed.full_name)
            if similarity < self._name_min_similarity:
                reasons.append(
                    f"El nombre detectado en el carnet ({parsed.full_name}) no coincide "
                    f"con el registrado ({job.expected_full_name})."
                )

        # 5. Validar fecha de vencimiento
        if parsed.expires_at is None:
            reasons.append(
                "No se pudo leer la fecha de vencimiento del carnet; por favor tome una foto más clara."
            )
        elif parsed.expires_at <= current_day:
            reasons.append(
                f"El carnet se encuentra vencido desde el {parsed.expires_at.strftime('%d/%m/%Y')}."
            )

        # 6. Validar nitidez general de lectura
        if parsed.average_confidence < self._ocr_min_conf and not reasons:
            reasons.append(
                f"La nitidez de las fotos del carnet es baja ({parsed.average_confidence:.0%}); "
                "por favor vuelva a tomar fotos más claras y sin reflejos."
            )

        if reasons:
            return DriverCiVerificationOutcome(
                driver_id=job.driver_id,
                status=VerificationDecision.REJECTED,
                notes=" ".join(reasons),
                detected_ci_number=parsed.ci_number,
                detected_ci_complement=parsed.ci_complement,
                detected_full_name=parsed.full_name,
                ci_expires_at=parsed.expires_at,
                confidence=parsed.average_confidence,
                ci_format=parsed.format_type,
                snapshot_hash=job.snapshot_hash,
            )

        expiry_label = (
            parsed.expires_at.strftime("%d/%m/%Y") if parsed.expires_at else "N/A"
        )
        return DriverCiVerificationOutcome(
            driver_id=job.driver_id,
            status=VerificationDecision.APPROVED,
            notes=(
                f"CI verificado automáticamente (formato {parsed.format_type}, "
                f"vigente hasta {expiry_label}, confianza {parsed.average_confidence:.0%})."
            ),
            detected_ci_number=parsed.ci_number,
            detected_ci_complement=parsed.ci_complement,
            detected_full_name=parsed.full_name,
            ci_expires_at=parsed.expires_at,
            confidence=parsed.average_confidence,
            ci_format=parsed.format_type,
            snapshot_hash=job.snapshot_hash,
        )
