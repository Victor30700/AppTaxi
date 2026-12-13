from __future__ import annotations

import re

from src.domain.models import OcrResult, ParsedPlate

# Patrones válidos de placas vehiculares bolivianas:
# Estándar actual: 3 o 4 dígitos + 3 letras (ej. 6658CAR, 2458XYZ, 985ABC)
# Antiguas/especiales: 2-4 dígitos + 2-3 letras
_BOLIVIA_PLATE_RE = re.compile(r"^(\d{3,4}[A-Z]{3}|\d{2,4}[A-Z]{2,3})$")
_NOISE_WORDS = {"BOLIVIA", "BOLIVIAS", "ESTADO", "PLURINACIONAL", "RUAT"}


def normalize_plate(raw: str) -> str:
    """Normaliza una placa a mayúsculas alfanuméricas sin guiones ni espacios."""
    return re.sub(r"[^A-Z0-9]", "", raw.upper())


def _is_noise(token: str) -> bool:
    if not token:
        return True
    for word in _NOISE_WORDS:
        if word in token:
            return True
    return False


def extract_bolivian_plate(ocr_result: OcrResult) -> ParsedPlate:
    """Extrae la placa boliviana más probable desde la salida OCR de un recorte."""
    if not ocr_result.lines:
        return ParsedPlate(normalized_plate=None, confidence=0.0, raw_candidates=[])

    raw_candidates: list[str] = []
    best_match: tuple[str, float] | None = None

    # 1. Evaluar cada línea individualmente
    clean_tokens: list[tuple[str, float]] = []
    for line in ocr_result.lines:
        norm = normalize_plate(line.text)
        if not norm or _is_noise(norm):
            continue
        raw_candidates.append(norm)
        clean_tokens.append((norm, line.confidence))

        if _BOLIVIA_PLATE_RE.match(norm):
            if best_match is None or line.confidence > best_match[1]:
                best_match = (norm, line.confidence)

    # 2. Si no hubo match directo en una sola línea, intentar unir pares adyacentes
    #    (ej. cuando el OCR lee "6658" y "CAR" en líneas separadas)
    if best_match is None and len(clean_tokens) >= 2:
        for idx in range(len(clean_tokens) - 1):
            t1, c1 = clean_tokens[idx]
            t2, c2 = clean_tokens[idx + 1]
            combined = f"{t1}{t2}"
            if _BOLIVIA_PLATE_RE.match(combined):
                avg_conf = (c1 + c2) / 2.0
                if best_match is None or avg_conf > best_match[1]:
                    best_match = (combined, avg_conf)

    if best_match is not None:
        return ParsedPlate(
            normalized_plate=best_match[0],
            confidence=best_match[1],
            raw_candidates=raw_candidates,
        )

    # 3. Fallback: devolver el candidato alfanumérico más largo si existe (para reportar en nota)
    fallback_tokens = [
        (t, c)
        for t, c in clean_tokens
        if any(ch.isdigit() for ch in t) and any(ch.isalpha() for ch in t)
    ]
    if fallback_tokens:
        fallback_tokens.sort(key=lambda item: (len(item[0]), item[1]), reverse=True)
        return ParsedPlate(
            normalized_plate=fallback_tokens[0][0],
            confidence=fallback_tokens[0][1],
            raw_candidates=raw_candidates,
        )

    return ParsedPlate(
        normalized_plate=None,
        confidence=0.0,
        raw_candidates=raw_candidates,
    )
