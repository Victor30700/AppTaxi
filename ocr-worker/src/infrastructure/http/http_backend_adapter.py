from __future__ import annotations

import logging

import requests

from src.domain.models import (
    DriverCiVerificationOutcome,
    PendingDriverCiJob,
    PendingPlateJob,
    PlateVerificationOutcome,
)

logger = logging.getLogger("ocr-worker.http")


class BackendRequestError(RuntimeError):
    """Error controlado y legible en español al comunicarse con el backend."""


class StaleVerificationError(BackendRequestError):
    """HTTP 409: Los datos o fotos cambiaron durante el procesamiento; resultado descartado."""


class HttpBackendAdapter:
    """Cliente HTTP para los 4 endpoints internos de verificación en NestJS y descarga de imágenes."""

    def __init__(
        self,
        backend_url: str,
        api_key: str,
        timeout_seconds: int = 30,
    ) -> None:
        self._base_url = backend_url.rstrip("/")
        self._timeout = timeout_seconds
        self._session = requests.Session()
        self._session.headers.update(
            {
                "X-Worker-Api-Key": api_key,
                "Accept": "application/json",
            }
        )

    def _request(
        self,
        method: str,
        path: str,
        *,
        params: dict | None = None,
        json: dict | None = None,
    ) -> requests.Response:
        url = f"{self._base_url}{path}"
        query_preview = (
            f"?{'&'.join(f'{k}={v}' for k, v in params.items())}" if params else ""
        )
        full_display_url = f"{url}{query_preview}"
        logger.info("Petición %s %s", method, full_display_url)

        try:
            resp = self._session.request(
                method=method,
                url=url,
                params=params,
                json=json,
                timeout=self._timeout,
            )
        except requests.exceptions.ConnectTimeout:
            raise BackendRequestError(
                f"Tiempo de espera agotado ({self._timeout}s) al intentar conectar con {full_display_url}."
            ) from None
        except requests.exceptions.ReadTimeout:
            raise BackendRequestError(
                f"El backend tardó más de {self._timeout}s en responder a {full_display_url}."
            ) from None
        except requests.exceptions.ConnectionError:
            raise BackendRequestError(
                f"No se pudo conectar con {full_display_url} (el backend no está encendido o rechazó la conexión)."
            ) from None
        except requests.exceptions.RequestException as exc:
            raise BackendRequestError(
                f"Error de red al consultar {full_display_url}: {exc}"
            ) from None

        if resp.status_code == 401:
            raise BackendRequestError(
                f"Acceso denegado (HTTP 401) en {full_display_url} — verifica que WORKER_API_KEY coincida con el backend."
            )
        if resp.status_code == 403:
            raise BackendRequestError(
                f"Sin permisos (HTTP 403) en {full_display_url}."
            )
        if resp.status_code == 409:
            detail = self._extract_error_message(resp)
            raise StaleVerificationError(detail)
        if resp.status_code >= 400:
            detail = self._extract_error_message(resp)
            raise BackendRequestError(
                f"Error HTTP {resp.status_code} en {method} {full_display_url}: {detail}"
            )

        return resp

    @staticmethod
    def _extract_error_message(resp: requests.Response) -> str:
        try:
            data = resp.json()
            msg = data.get("message")
            if isinstance(msg, list):
                return "; ".join(str(m) for m in msg)
            if msg:
                return str(msg)
        except ValueError:
            pass
        return (resp.text or resp.reason or "Sin detalle").strip()[:200]

    def fetch_pending_plates(self, limit: int) -> list[PendingPlateJob]:
        resp = self._request(
            "GET", "/internal/verifications/plates/pending", params={"limit": limit}
        )
        payload = resp.json()
        items = payload.get("items", payload) if isinstance(payload, dict) else payload

        return [
            PendingPlateJob(
                vehicle_id=str(item["vehicleId"]),
                expected_plate=str(item["expectedPlate"]),
                plate_photo_url=str(item["platePhotoUrl"]),
                plate_photo_id=item.get("platePhotoId"),
                snapshot_hash=str(item.get("snapshotHash", "")),
            )
            for item in items
        ]

    def fetch_pending_drivers(self, limit: int) -> list[PendingDriverCiJob]:
        resp = self._request(
            "GET", "/internal/verifications/drivers/pending", params={"limit": limit}
        )
        payload = resp.json()
        items = payload.get("items", payload) if isinstance(payload, dict) else payload

        return [
            PendingDriverCiJob(
                driver_id=str(item["driverId"]),
                expected_ci_number=str(item["expectedCiNumber"]),
                expected_ci_complement=item.get("expectedCiComplement"),
                expected_full_name=str(item["expectedFullName"]),
                ci_front_url=str(item["ciFrontUrl"]),
                ci_back_url=str(item["ciBackUrl"]),
                snapshot_hash=str(item.get("snapshotHash", "")),
            )
            for item in items
        ]

    def submit_plate_result(self, outcome: PlateVerificationOutcome) -> None:
        body = {
            "snapshotHash": outcome.snapshot_hash,
            "status": outcome.status.value,
            "notes": outcome.notes,
            "detectedPlate": outcome.detected_plate,
            "confidence": round(outcome.confidence, 4),
        }
        self._request(
            "POST",
            f"/internal/verifications/plates/{outcome.vehicle_id}/result",
            json=body,
        )

    def submit_driver_result(self, outcome: DriverCiVerificationOutcome) -> None:
        body = {
            "snapshotHash": outcome.snapshot_hash,
            "status": outcome.status.value,
            "notes": outcome.notes,
            "detectedCiNumber": outcome.detected_ci_number,
            "detectedCiComplement": outcome.detected_ci_complement,
            "detectedFullName": outcome.detected_full_name,
            "ciExpiresAt": (
                outcome.ci_expires_at.isoformat() if outcome.ci_expires_at else None
            ),
            "confidence": round(outcome.confidence, 4),
            "ciFormat": outcome.ci_format,
        }
        self._request(
            "POST",
            f"/internal/verifications/drivers/{outcome.driver_id}/result",
            json=body,
        )

    def download(self, url: str):
        import cv2
        import numpy as np

        try:
            resp = requests.get(url, timeout=self._timeout)
        except requests.exceptions.Timeout:
            raise BackendRequestError(
                f"Tiempo de espera agotado ({self._timeout}s) al descargar la imagen."
            ) from None
        except requests.exceptions.ConnectionError:
            raise BackendRequestError(
                "No se pudo conectar con Storage para descargar la imagen."
            ) from None

        if resp.status_code >= 400:
            raise BackendRequestError(
                f"Error HTTP {resp.status_code} al descargar imagen desde Storage."
            )

        arr = np.frombuffer(resp.content, dtype=np.uint8)
        image = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if image is None:
            raise BackendRequestError(
                "La imagen descargada no tiene un formato válido o está dañada."
            )
        return image
