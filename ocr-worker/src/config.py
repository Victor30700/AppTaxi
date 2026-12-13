from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path


WORKER_ROOT = Path(__file__).resolve().parents[1]


def _load_dotenv(env_path: Path) -> None:
    """Carga variables simples KEY=VALUE desde .env si no existen ya en el entorno."""
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


@dataclass(frozen=True)
class WorkerConfig:
    backend_url: str
    worker_api_key: str
    batch_limit: int
    plate_model_path: Path
    plate_confidence_threshold: float
    ocr_min_confidence: float
    name_min_similarity: float
    request_timeout_seconds: int
    max_batches_per_run: int
    run_mode: str
    poll_interval_seconds: int

    @classmethod
    def from_env(cls, env_file: Path | None = None) -> "WorkerConfig":
        _load_dotenv(env_file or (WORKER_ROOT / ".env"))

        backend_url = os.getenv("BACKEND_URL", "http://localhost:3000/api/v1").rstrip("/")
        worker_api_key = os.getenv("WORKER_API_KEY", "").strip()
        batch_limit = max(1, min(50, int(os.getenv("OCR_BATCH_LIMIT", "15"))))

        raw_model_path = os.getenv(
            "PLATE_MODEL_PATH", str(WORKER_ROOT / "models" / "license-plate" / "best.pt")
        )
        plate_model_path = Path(raw_model_path)
        if not plate_model_path.is_absolute():
            plate_model_path = WORKER_ROOT / plate_model_path

        return cls(
            backend_url=backend_url,
            worker_api_key=worker_api_key,
            batch_limit=batch_limit,
            plate_model_path=plate_model_path,
            plate_confidence_threshold=float(
                os.getenv("PLATE_CONFIDENCE_THRESHOLD", "0.25")
            ),
            ocr_min_confidence=float(os.getenv("OCR_MIN_CONFIDENCE", "0.85")),
            name_min_similarity=float(os.getenv("NAME_MIN_SIMILARITY", "0.78")),
            request_timeout_seconds=int(os.getenv("REQUEST_TIMEOUT_SECONDS", "30")),
            max_batches_per_run=max(1, int(os.getenv("OCR_MAX_BATCHES_PER_RUN", "50"))),
            run_mode=os.getenv("OCR_RUN_MODE", "once").strip().lower(),
            poll_interval_seconds=max(
                10, int(os.getenv("OCR_POLL_INTERVAL_SECONDS", "300"))
            ),
        )
