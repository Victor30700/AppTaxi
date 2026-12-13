from __future__ import annotations

import time

import numpy as np
from rapidocr import RapidOCR

from src.domain.models import OcrLine, OcrResult


class RapidOcrAdapter:
    """Adaptador OCR basado en RapidOCR (ONNX Runtime en CPU)."""

    def __init__(self) -> None:
        self._engine = RapidOCR()

    def read(self, image: np.ndarray) -> OcrResult:
        if image is None or image.size == 0:
            return OcrResult(lines=[], elapsed_ms=0.0)

        start = time.perf_counter()
        output = self._engine(image)
        elapsed_ms = (time.perf_counter() - start) * 1000.0

        lines: list[OcrLine] = []
        txts = getattr(output, "txts", None)
        scores = getattr(output, "scores", None)

        if txts:
            score_list = list(scores) if scores is not None else [0.0] * len(txts)
            for idx, txt in enumerate(txts):
                clean = str(txt).strip()
                if clean:
                    conf = float(score_list[idx]) if idx < len(score_list) else 0.0
                    lines.append(OcrLine(text=clean, confidence=conf))

        return OcrResult(lines=lines, elapsed_ms=elapsed_ms)
