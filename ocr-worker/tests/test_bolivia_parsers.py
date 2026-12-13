from __future__ import annotations

import sys
import unittest
from datetime import date
from pathlib import Path

WORKER_ROOT = Path(__file__).resolve().parents[1]
if str(WORKER_ROOT) not in sys.path:
    sys.path.insert(0, str(WORKER_ROOT))

from src.application.verify_driver_ci_use_case import VerifyDriverCiUseCase
from src.domain.models import (
    OcrLine,
    OcrResult,
    PendingDriverCiJob,
    QrResult,
    VerificationDecision,
)
from src.domain.parsers.bolivia_ci_parser import (
    compute_name_similarity,
    parse_bolivian_ci,
)
from src.domain.parsers.bolivia_plate_parser import (
    extract_bolivian_plate,
    normalize_plate,
)


class _StubOcrEngine:
    def __init__(self, responses: list[OcrResult]) -> None:
        self._responses = list(responses)

    def read(self, _image) -> OcrResult:
        return self._responses.pop(0)


class _StubQrReader:
    def decode(self, _image) -> QrResult:
        return QrResult(found=False)


class BoliviaPlateParserTests(unittest.TestCase):
    def test_extracts_plate_and_ignores_bolivia_header(self) -> None:
        ocr = OcrResult(
            lines=[
                OcrLine(text="6658CAR", confidence=1.0),
                OcrLine(text='"BOLIVIA\'S', confidence=0.849),
            ]
        )
        parsed = extract_bolivian_plate(ocr)
        self.assertEqual(parsed.normalized_plate, "6658CAR")
        self.assertEqual(parsed.confidence, 1.0)
        self.assertEqual(normalize_plate("6658-CAR"), "6658CAR")

    def test_combines_split_plate_lines(self) -> None:
        ocr = OcrResult(
            lines=[
                OcrLine(text="BOLIVIA", confidence=0.99),
                OcrLine(text="2458", confidence=0.96),
                OcrLine(text="XYZ", confidence=0.94),
            ]
        )
        parsed = extract_bolivian_plate(ocr)
        self.assertEqual(parsed.normalized_plate, "2458XYZ")
        self.assertAlmostEqual(parsed.confidence, 0.95)


class BoliviaCiParserTests(unittest.TestCase):
    def test_parses_biometric_bolivian_ci(self) -> None:
        front = OcrResult(
            lines=[
                OcrLine("ESTADO PLURINACIONAL DE BOLIVIA", 0.984),
                OcrLine("CÉDULA DE", 0.992),
                OcrLine("SERVICIO GENERAL DE IDENTIFICACIÓN PERSONAL", 0.999),
                OcrLine("IDENTIDAD", 1.0),
                OcrLine("0000001-LA", 1.0),
                OcrLine("SERIE", 1.0),
                OcrLine("21333", 1.0),
                OcrLine("NOMBRES:", 1.0),
                OcrLine("MARÍA RENEÉ", 0.96),
                OcrLine("APELLIDOS:", 0.999),
                OcrLine("RODRIGUEZ GONZALEZ", 0.995),
                OcrLine("FECHA DENACIMIENTO:", 0.983),
                OcrLine("05/04/2003", 1.0),
                OcrLine("FECHA DE EMISIÓN:", 0.986),
                OcrLine("FECHA DE EXPIRACIÓN:", 0.986),
                OcrLine("01/11/2023", 1.0),
                OcrLine("01/11/2028", 1.0),
                OcrLine("N°1234567", 0.999),
            ]
        )
        back = OcrResult(
            lines=[
                OcrLine("LUGAR DE NACIMIENTO", 0.973),
                OcrLine("0304053F2806125B0L<<<<<<<<<<<6", 0.998),
                OcrLine("RODRIGUEZ<GONZALEZ<<MARIA<<<<R", 0.998),
            ]
        )

        parsed = parse_bolivian_ci(front, back)
        self.assertTrue(parsed.is_bolivian_ci)
        self.assertEqual(parsed.format_type, "BIOMETRIC")
        self.assertEqual(parsed.ci_number, "1234567")
        self.assertIsNone(parsed.ci_complement)
        self.assertEqual(parsed.full_name, "MARIA RENEE RODRIGUEZ GONZALEZ")
        self.assertEqual(parsed.expires_at, date(2028, 11, 1))
        self.assertTrue(parsed.mrz_detected)

    def test_parses_legacy_bolivian_ci(self) -> None:
        front = OcrResult(
            lines=[
                OcrLine("ESTADO PLURINACIONAL DE BOLIVIA", 0.987),
                OcrLine("CÉDULA DEIDENTIDAD", 0.989),
                OcrLine("0487529 7C-A4", 0.975),
                OcrLine("serie", 1.0),
                OcrLine("77777", 1.0),
                OcrLine("No.", 1.0),
                OcrLine("9455725", 1.0),
                OcrLine("de", 1.0),
                OcrLine("COCHABAMBA", 1.0),
                OcrLine("Válida hasta el", 0.998),
                OcrLine("28 de Septiembre de 2026", 0.999),
            ]
        )
        back = OcrResult(
            lines=[
                OcrLine("EL SERVICIO GENERAL DE IDENTIFICACIÓN PERSONAL", 0.973),
                OcrLine("CERTIFICA: Que la firma, fotografía", 0.998),
                OcrLine("A:", 0.999),
                OcrLine("JOHN FELIX ANTHONY CENA", 0.98),
                OcrLine("Nacido el 4 de Marzo de 1997", 0.996),
            ]
        )

        parsed = parse_bolivian_ci(front, back)
        self.assertTrue(parsed.is_bolivian_ci)
        self.assertEqual(parsed.format_type, "LEGACY")
        self.assertEqual(parsed.ci_number, "9455725")
        self.assertEqual(parsed.issued_dept, "CB")
        self.assertEqual(parsed.full_name, "JOHN FELIX ANTHONY CENA")
        self.assertEqual(parsed.expires_at, date(2026, 9, 28))
        self.assertEqual(parsed.birth_date, date(1997, 3, 4))

    def test_verify_use_case_reports_all_discrepancies_on_rejected_ci(self) -> None:
        front = OcrResult(
            lines=[
                OcrLine("ESTADO PLURINACIONAL DE BOLIVIA", 0.99),
                OcrLine("CÉDULA DE IDENTIDAD", 0.99),
                OcrLine("No.", 1.0),
                OcrLine("9455725", 1.0),
                OcrLine("Válida hasta el", 0.99),
                OcrLine("28 de Septiembre de 2024", 0.99),
            ]
        )
        back = OcrResult(
            lines=[
                OcrLine("EL SERVICIO GENERAL DE IDENTIFICACIÓN PERSONAL", 0.98),
                OcrLine("CERTIFICA: Que la firma", 0.99),
                OcrLine("A:", 0.99),
                OcrLine("JOHN FELIX ANTHONY CENA", 0.98),
            ]
        )

        uc = VerifyDriverCiUseCase(
            ocr_engine=_StubOcrEngine([front, back]),
            qr_reader=_StubQrReader(),
        )
        job = PendingDriverCiJob(
            driver_id="drv-1",
            expected_ci_number="1111111",
            expected_ci_complement=None,
            expected_full_name="Carlos Perez Mamani",
            ci_front_url="",
            ci_back_url="",
        )
        outcome = uc.verify_images(job, None, None, today=date(2026, 12, 13))
        self.assertEqual(outcome.status, VerificationDecision.REJECTED)
        self.assertIn("no coincide con el registrado (1111111)", outcome.notes)
        self.assertIn("El nombre detectado", outcome.notes)
        self.assertIn("vencido desde el 28/09/2024", outcome.notes)

    def test_name_similarity_handles_order_and_accents(self) -> None:
        sim = compute_name_similarity(
            "María Reneé Rodríguez González", "RODRIGUEZ GONZALEZ MARIA RENEE"
        )
        self.assertGreaterEqual(sim, 0.95)


if __name__ == "__main__":
    unittest.main()
