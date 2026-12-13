from __future__ import annotations

import cv2
import numpy as np

from src.domain.models import QrResult


class OpenCvQrAdapter:
    """Adaptador liviano de lectura de códigos QR con OpenCV."""

    def __init__(self) -> None:
        self._detector = cv2.QRCodeDetector()

    def decode(self, image: np.ndarray) -> QrResult:
        if image is None or image.size == 0:
            return QrResult(found=False)

        data, _, _ = self._detector.detectAndDecode(image)
        if data and data.strip():
            return QrResult(found=True, decoded_text=data.strip())

        return QrResult(found=False)
