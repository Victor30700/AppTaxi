from __future__ import annotations

from pathlib import Path

import cv2
import numpy as np

from src.domain.models import (
    BoundingBox,
    DocumentInspectionResult,
    QrResult,
    RegionAnalysis,
)
from src.domain.ports import ObjectDetectorPort, OcrEnginePort, QrReaderPort


class InspectDocumentUseCase:
    """Pipeline diagnóstico: Detección (YOLO) -> Recorte -> OCR (RapidOCR) + QR."""

    def __init__(
        self,
        detector: ObjectDetectorPort,
        ocr_engine: OcrEnginePort,
        qr_reader: QrReaderPort,
    ) -> None:
        self._detector = detector
        self._ocr_engine = ocr_engine
        self._qr_reader = qr_reader

    def execute(
        self,
        image_path: str | Path,
        output_dir: str | Path | None = None,
        confidence_threshold: float = 0.25,
        run_full_image_ocr: bool = False,
        check_qr: bool = False,
    ) -> DocumentInspectionResult:
        path = Path(image_path)
        image = self._load_image(path)
        height, width = image.shape[:2]

        detections, detection_ms = self._detector.detect(
            image, confidence_threshold=confidence_threshold
        )

        out_path: Path | None = None
        if output_dir is not None:
            out_path = Path(output_dir)
            out_path.mkdir(parents=True, exist_ok=True)

        annotated = image.copy()
        regions: list[RegionAnalysis] = []
        qr_result = QrResult(found=False)

        if check_qr:
            qr_result = self._qr_reader.decode(image)

        for idx, det in enumerate(detections, start=1):
            crop = self._crop_with_padding(image, det.bbox, width, height, pad_ratio=0.04)
            ocr_result = self._ocr_engine.read(crop)

            if check_qr and not qr_result.found:
                crop_qr = self._qr_reader.decode(crop)
                if crop_qr.found:
                    qr_result = crop_qr

            crop_file: str | None = None
            if out_path is not None:
                safe_cls = det.class_name.replace(" ", "_").replace("/", "_")
                crop_target = out_path / f"{path.stem}_crop{idx}_{safe_cls}.png"
                cv2.imwrite(str(crop_target), crop)
                crop_file = str(crop_target)

            # Dibujar caja en imagen anotada
            cv2.rectangle(
                annotated,
                (det.bbox.x1, det.bbox.y1),
                (det.bbox.x2, det.bbox.y2),
                (102, 240, 212),
                2,
            )
            label = f"{det.class_name} {det.confidence:.2f}"
            cv2.putText(
                annotated,
                label,
                (det.bbox.x1, max(18, det.bbox.y1 - 6)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.55,
                (102, 240, 212),
                2,
            )

            regions.append(
                RegionAnalysis(
                    detection=det,
                    ocr=ocr_result,
                    crop_path=crop_file,
                )
            )

        annotated_file: str | None = None
        if out_path is not None:
            annotated_target = out_path / f"{path.stem}_annotated.png"
            cv2.imwrite(str(annotated_target), annotated)
            annotated_file = str(annotated_target)

        full_ocr = self._ocr_engine.read(image) if run_full_image_ocr else None

        return DocumentInspectionResult(
            image_path=str(path),
            model_classes=self._detector.class_names,
            detection_elapsed_ms=detection_ms,
            regions=regions,
            full_image_ocr=full_ocr,
            qr=qr_result,
            annotated_path=annotated_file,
        )

    @staticmethod
    def _load_image(path: Path) -> np.ndarray:
        if not path.exists():
            raise FileNotFoundError(f"No se encontró la imagen: {path}")
        # Soporta rutas con caracteres especiales en Windows
        data = np.fromfile(str(path), dtype=np.uint8)
        image = cv2.imdecode(data, cv2.IMREAD_COLOR)
        if image is None:
            raise ValueError(f"No se pudo decodificar la imagen: {path}")
        return image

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
