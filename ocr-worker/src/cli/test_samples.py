from __future__ import annotations

import sys
from pathlib import Path

import cv2
import numpy as np

WORKER_ROOT = Path(__file__).resolve().parents[2]
if str(WORKER_ROOT) not in sys.path:
    sys.path.insert(0, str(WORKER_ROOT))

from src.application.verify_driver_ci_use_case import VerifyDriverCiUseCase
from src.application.verify_plate_use_case import VerifyPlateUseCase
from src.config import WorkerConfig
from src.domain.models import PendingDriverCiJob, PendingPlateJob
from src.infrastructure.detection.yolo_detector_adapter import YoloDetectorAdapter
from src.infrastructure.ocr.rapidocr_adapter import RapidOcrAdapter
from src.infrastructure.qr.opencv_qr_adapter import OpenCvQrAdapter


def load_image(path: Path) -> np.ndarray:
    data = np.fromfile(str(path), dtype=np.uint8)
    image = cv2.imdecode(data, cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError(f"No se pudo leer la imagen: {path}")
    return image


def main() -> None:
    config = WorkerConfig.from_env()
    samples_dir = WORKER_ROOT / "samples"

    print("Inicializando RapidOCR (ONNX Runtime CPU) y lector QR (sin YOLO para CI)...")
    ocr_engine = RapidOcrAdapter()
    qr_reader = OpenCvQrAdapter()

    # 1. Prueba de placa con YOLO + RapidOCR + parser Bolivia
    plate_sample = samples_dir / "plates" / "plate_vehiculo.png"
    if plate_sample.exists() and config.plate_model_path.exists():
        print("\n=== PRUEBA PLACA (YOLO + RapidOCR + Reglas Bolivia) ===")
        plate_detector = YoloDetectorAdapter(config.plate_model_path, device="cpu")
        plate_uc = VerifyPlateUseCase(
            detector=plate_detector,
            ocr_engine=ocr_engine,
            plate_confidence_threshold=config.plate_confidence_threshold,
            ocr_min_confidence=config.ocr_min_confidence,
        )
        img = load_image(plate_sample)
        job_ok = PendingPlateJob(
            vehicle_id="sample-v1",
            expected_plate="6658-CAR",
            plate_photo_url=str(plate_sample),
        )
        res_ok = plate_uc.verify_image(job_ok, img)
        print(f"  [Esperado 6658-CAR] -> {res_ok.status.value} | {res_ok.notes}")

        job_bad = PendingPlateJob(
            vehicle_id="sample-v2",
            expected_plate="9999-XYZ",
            plate_photo_url=str(plate_sample),
        )
        res_bad = plate_uc.verify_image(job_bad, img)
        print(f"  [Esperado 9999-XYZ] -> {res_bad.status.value} | {res_bad.notes}")

    # 2. Prueba de CIs (Biométrico nuevo + Antiguo) con RapidOCR directo + QR (SIN YOLO)
    ci_uc = VerifyDriverCiUseCase(
        ocr_engine=ocr_engine,
        qr_reader=qr_reader,
        ocr_min_confidence=config.ocr_min_confidence,
        name_min_similarity=config.name_min_similarity,
    )

    ci_pairs = [
        (
            "CI Biométrico Nuevo",
            samples_dir / "ci" / "front.png",
            samples_dir / "ci" / "back.png",
            PendingDriverCiJob(
                driver_id="sample-d1",
                expected_ci_number="1234567",
                expected_ci_complement=None,
                expected_full_name="María Reneé Rodriguez Gonzalez",
                ci_front_url="",
                ci_back_url="",
            ),
        ),
        (
            "CI Antiguo (Laminado/PVC)",
            samples_dir / "ci" / "fornt-jhon.png",
            samples_dir / "ci" / "back-jhon.png",
            PendingDriverCiJob(
                driver_id="sample-d2",
                expected_ci_number="9455725",
                expected_ci_complement=None,
                expected_full_name="John Felix Anthony Cena",
                ci_front_url="",
                ci_back_url="",
            ),
        ),
    ]

    print("\n=== PRUEBA CI BOLIVIANO (RapidOCR directo + QR/MRZ, SIN YOLO) ===")
    for label, front_p, back_p, job in ci_pairs:
        if front_p.exists() and back_p.exists():
            front_img = load_image(front_p)
            back_img = load_image(back_p)
            res = ci_uc.verify_images(job, front_img, back_img)
            print(f"  [{label}] -> {res.status.value} (formato={res.ci_format})")
            print(f"    CI={res.detected_ci_number} | Nombre={res.detected_full_name} | Vence={res.ci_expires_at}")
            print(f"    Notas: {res.notes}")


if __name__ == "__main__":
    main()
