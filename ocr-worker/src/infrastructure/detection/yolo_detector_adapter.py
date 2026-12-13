from __future__ import annotations

import time
from pathlib import Path

import numpy as np
from ultralytics import YOLO

from src.domain.models import BoundingBox, Detection


class YoloDetectorAdapter:
    """Adaptador de detección de objetos basado en Ultralytics YOLO (CPU)."""

    def __init__(self, model_path: str | Path, device: str = "cpu") -> None:
        self._model_path = Path(model_path)
        if not self._model_path.exists():
            raise FileNotFoundError(
                f"No se encontró el archivo de modelo YOLO: {self._model_path}"
            )
        self._device = device
        self._model = YOLO(str(self._model_path))

    @property
    def class_names(self) -> dict[int, str]:
        return {int(k): str(v) for k, v in self._model.names.items()}

    def detect(
        self, image: np.ndarray, confidence_threshold: float = 0.25
    ) -> tuple[list[Detection], float]:
        start = time.perf_counter()
        results = self._model.predict(
            source=image,
            conf=confidence_threshold,
            device=self._device,
            verbose=False,
        )
        elapsed_ms = (time.perf_counter() - start) * 1000.0

        detections: list[Detection] = []
        if not results:
            return detections, elapsed_ms

        result = results[0]
        names = self.class_names
        if result.boxes is None:
            return detections, elapsed_ms

        for box in result.boxes:
            x1, y1, x2, y2 = [int(round(v)) for v in box.xyxy[0].tolist()]
            cls_id = int(box.cls[0].item())
            conf = float(box.conf[0].item())
            detections.append(
                Detection(
                    class_id=cls_id,
                    class_name=names.get(cls_id, str(cls_id)),
                    confidence=conf,
                    bbox=BoundingBox(x1=x1, y1=y1, x2=x2, y2=y2),
                )
            )

        detections.sort(key=lambda d: d.confidence, reverse=True)
        return detections, elapsed_ms
