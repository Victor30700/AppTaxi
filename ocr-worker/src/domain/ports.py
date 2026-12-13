from __future__ import annotations

from typing import Protocol

import numpy as np

from src.domain.models import (
    Detection,
    DriverCiVerificationOutcome,
    OcrResult,
    PendingDriverCiJob,
    PendingPlateJob,
    PlateVerificationOutcome,
    QrResult,
)


class ObjectDetectorPort(Protocol):
    @property
    def class_names(self) -> dict[int, str]: ...

    def detect(
        self, image: np.ndarray, confidence_threshold: float = 0.25
    ) -> tuple[list[Detection], float]:
        """Returns (detections, elapsed_ms)."""
        ...


class OcrEnginePort(Protocol):
    def read(self, image: np.ndarray) -> OcrResult: ...


class QrReaderPort(Protocol):
    def decode(self, image: np.ndarray) -> QrResult: ...


class ImageDownloaderPort(Protocol):
    def download(self, url: str) -> np.ndarray: ...


class VerificationBackendPort(Protocol):
    def fetch_pending_plates(self, limit: int) -> list[PendingPlateJob]: ...

    def fetch_pending_drivers(self, limit: int) -> list[PendingDriverCiJob]: ...

    def submit_plate_result(self, outcome: PlateVerificationOutcome) -> None: ...

    def submit_driver_result(self, outcome: DriverCiVerificationOutcome) -> None: ...
