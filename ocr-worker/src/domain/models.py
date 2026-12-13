from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date
from enum import Enum


class VerificationDecision(str, Enum):
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


@dataclass(frozen=True)
class BoundingBox:
    x1: int
    y1: int
    x2: int
    y2: int

    @property
    def width(self) -> int:
        return max(0, self.x2 - self.x1)

    @property
    def height(self) -> int:
        return max(0, self.y2 - self.y1)


@dataclass(frozen=True)
class Detection:
    class_id: int
    class_name: str
    confidence: float
    bbox: BoundingBox


@dataclass(frozen=True)
class OcrLine:
    text: str
    confidence: float


@dataclass(frozen=True)
class OcrResult:
    lines: list[OcrLine] = field(default_factory=list)
    elapsed_ms: float = 0.0

    @property
    def full_text(self) -> str:
        return " | ".join(line.text for line in self.lines if line.text.strip())

    @property
    def average_confidence(self) -> float:
        if not self.lines:
            return 0.0
        return sum(line.confidence for line in self.lines) / len(self.lines)


@dataclass(frozen=True)
class QrResult:
    found: bool
    decoded_text: str | None = None


@dataclass(frozen=True)
class RegionAnalysis:
    detection: Detection
    ocr: OcrResult
    crop_path: str | None = None


@dataclass(frozen=True)
class DocumentInspectionResult:
    image_path: str
    model_classes: dict[int, str]
    detection_elapsed_ms: float
    regions: list[RegionAnalysis] = field(default_factory=list)
    full_image_ocr: OcrResult | None = None
    qr: QrResult = field(default_factory=lambda: QrResult(found=False))
    annotated_path: str | None = None


# --- Modelos de verificación de negocio (AppTaxi Bolivia) ---


@dataclass(frozen=True)
class PendingPlateJob:
    vehicle_id: str
    expected_plate: str
    plate_photo_url: str
    plate_photo_id: str | None = None
    snapshot_hash: str = ""


@dataclass(frozen=True)
class PendingDriverCiJob:
    driver_id: str
    expected_ci_number: str
    expected_ci_complement: str | None
    expected_full_name: str
    ci_front_url: str
    ci_back_url: str
    snapshot_hash: str = ""


@dataclass(frozen=True)
class ParsedPlate:
    normalized_plate: str | None
    confidence: float
    raw_candidates: list[str] = field(default_factory=list)


@dataclass(frozen=True)
class ParsedBolivianCi:
    format_type: str  # "BIOMETRIC" | "LEGACY" | "UNKNOWN"
    is_bolivian_ci: bool
    ci_number: str | None = None
    ci_complement: str | None = None
    issued_dept: str | None = None
    full_name: str | None = None
    expires_at: date | None = None
    birth_date: date | None = None
    mrz_detected: bool = False
    qr_text: str | None = None
    average_confidence: float = 0.0


@dataclass(frozen=True)
class PlateVerificationOutcome:
    vehicle_id: str
    status: VerificationDecision
    notes: str
    detected_plate: str | None = None
    confidence: float = 0.0
    snapshot_hash: str = ""


@dataclass(frozen=True)
class DriverCiVerificationOutcome:
    driver_id: str
    status: VerificationDecision
    notes: str
    detected_ci_number: str | None = None
    detected_ci_complement: str | None = None
    detected_full_name: str | None = None
    ci_expires_at: date | None = None
    confidence: float = 0.0
    ci_format: str = "UNKNOWN"
    snapshot_hash: str = ""
