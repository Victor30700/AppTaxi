from __future__ import annotations

import re
import unicodedata
from datetime import date
from difflib import SequenceMatcher

from src.domain.models import OcrLine, OcrResult, ParsedBolivianCi, QrResult

_SPANISH_MONTHS: dict[str, int] = {
    "ENERO": 1,
    "FEBRERO": 2,
    "MARZO": 3,
    "ABRIL": 4,
    "MAYO": 5,
    "JUNIO": 6,
    "JULIO": 7,
    "AGOSTO": 8,
    "SEPTIEMBRE": 9,
    "SETIEMBRE": 9,
    "OCTUBRE": 10,
    "NOVIEMBRE": 11,
    "DICIEMBRE": 12,
}

_BOLIVIA_DEPTS: dict[str, str] = {
    "LA PAZ": "LP",
    "LP": "LP",
    "COCHABAMBA": "CB",
    "CB": "CB",
    "CBBA": "CB",
    "SANTA CRUZ": "SC",
    "SC": "SC",
    "SCZ": "SC",
    "ORURO": "OR",
    "OR": "OR",
    "POTOSI": "PT",
    "PT": "PT",
    "TARIJA": "TJ",
    "TJ": "TJ",
    "CHUQUISACA": "CH",
    "SUCRE": "CH",
    "CH": "CH",
    "BENI": "BE",
    "BE": "BE",
    "PANDO": "PD",
    "PD": "PD",
}

_NUMERIC_DATE_RE = re.compile(r"\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\b")
_SPANISH_TEXT_DATE_RE = re.compile(
    r"\b(\d{1,2})\s+DE\s+([A-Z]+)\s+DE\s+(\d{4})\b"
)
_CI_INLINE_RE = re.compile(
    r"(?:N[°ºO.]?\s*|NO\.?\s*|NRO\.?\s*|C\.?I\.?\s*)(\d{5,9})(?:[-\s]?([0-9][A-Z]|[A-Z0-9]{2}))?\b"
)
_CI_PURE_VALUE_RE = re.compile(r"^(\d{5,9})(?:[-\s]?([0-9][A-Z]))?$")
_MRZ_LINE2_RE = re.compile(r"(\d{6})\d[MF<](\d{6})\dB[O0]L")


def strip_accents_upper(text: str) -> str:
    normalized = unicodedata.normalize("NFD", text)
    without_accents = "".join(
        ch for ch in normalized if unicodedata.category(ch) != "Mn"
    )
    return re.sub(r"\s+", " ", without_accents).strip().upper()


def _safe_date(year: int, month: int, day: int) -> date | None:
    try:
        return date(year, month, day)
    except ValueError:
        return None


def parse_spanish_date(text: str) -> date | None:
    norm = strip_accents_upper(text)

    match_num = _NUMERIC_DATE_RE.search(norm)
    if match_num:
        day, month, year = (
            int(match_num.group(1)),
            int(match_num.group(2)),
            int(match_num.group(3)),
        )
        return _safe_date(year, month, day)

    match_txt = _SPANISH_TEXT_DATE_RE.search(norm)
    if match_txt:
        day = int(match_txt.group(1))
        month_name = match_txt.group(2)
        year = int(match_txt.group(3))
        month = _SPANISH_MONTHS.get(month_name)
        if month:
            return _safe_date(year, month, day)

    return None


def _parse_mrz_yymmdd(yymmdd: str, is_expiry: bool) -> date | None:
    if len(yymmdd) != 6 or not yymmdd.isdigit():
        return None
    yy = int(yymmdd[0:2])
    mm = int(yymmdd[2:4])
    dd = int(yymmdd[4:6])
    if is_expiry:
        year = 2000 + yy
    else:
        current_yy = date.today().year % 100
        year = (2000 + yy) if yy <= current_yy else (1900 + yy)
    return _safe_date(year, mm, dd)


def _detect_is_bolivian_ci(all_norm_lines: list[str]) -> bool:
    joined = " ".join(all_norm_lines)
    markers = [
        "BOLIVIA",
        "CEDULA DE IDENTIDAD",
        "CEDULA DEIDENTIDAD",
        "IDENTIDAD",
        "SEGIP",
        "SERVICIO GENERAL DE IDENTIFICACION",
    ]
    hits = sum(1 for m in markers if m in joined)
    return hits >= 2


def _detect_format(front_norm: list[str], back_norm: list[str]) -> str:
    front_joined = " ".join(front_norm)
    back_joined = " ".join(back_norm)

    if (
        "EXPIRACION" in front_joined
        or "APELLIDOS" in front_joined
        or "<<" in back_joined
    ):
        return "BIOMETRIC"

    if (
        "VALIDA HASTA" in front_joined
        or "CERTIFICA" in back_joined
        or "NACIDO EL" in back_joined
    ):
        return "LEGACY"

    return "UNKNOWN"


def _extract_ci_number(front_norm: list[str]) -> tuple[str | None, str | None]:
    # 1. Buscar en la misma línea con etiqueta explícita (ej. "N°1234567" o "No. 9455725-1A")
    for idx, line in enumerate(front_norm):
        if "SERIE" in line or "SECCION" in line:
            continue

        # Caso etiqueta sola en su línea: "NO." / "N°" / "NRO." seguida del número en la siguiente línea
        if line in {"NO.", "NO", "N°", "NRO.", "NRO", "CI", "C.I."}:
            if idx + 1 < len(front_norm):
                next_val = front_norm[idx + 1].replace(" ", "")
                m_val = _CI_PURE_VALUE_RE.match(next_val)
                if m_val:
                    return m_val.group(1), m_val.group(2)

        # Caso en la misma línea: "N°1234567" o "NO. 9455725-1A"
        if any(prefix in line for prefix in ("N°", "NO.", "NO ", "NRO", "C.I", "CI ")):
            m_inline = _CI_INLINE_RE.search(line)
            if m_inline:
                return m_inline.group(1), m_inline.group(2)

    return None, None


def _extract_issued_dept(front_norm: list[str]) -> str | None:
    for idx, line in enumerate(front_norm):
        if line == "DE" and idx + 1 < len(front_norm):
            candidate = front_norm[idx + 1]
            if candidate in _BOLIVIA_DEPTS:
                return _BOLIVIA_DEPTS[candidate]
        if line in _BOLIVIA_DEPTS:
            return _BOLIVIA_DEPTS[line]
    return None


def _extract_dates_and_mrz(
    front_norm: list[str], back_norm: list[str], format_type: str
) -> tuple[date | None, date | None, bool, str | None]:
    birth_date: date | None = None
    expires_at: date | None = None
    mrz_detected = False
    mrz_name: str | None = None

    # 1. Revisar MRZ en el reverso (CI biométrico)
    for idx, line in enumerate(back_norm):
        compact = line.replace(" ", "")
        m_mrz = _MRZ_LINE2_RE.search(compact)
        if m_mrz:
            mrz_detected = True
            birth_date = _parse_mrz_yymmdd(m_mrz.group(1), is_expiry=False)
            expires_at = _parse_mrz_yymmdd(m_mrz.group(2), is_expiry=True)
            if idx + 1 < len(back_norm) and "<" in back_norm[idx + 1]:
                raw_mrz_name = back_norm[idx + 1].replace("<", " ")
                mrz_name = re.sub(r"\s+", " ", raw_mrz_name).strip()
            break

    # 2. Fechas en el anverso según formato
    if format_type == "LEGACY":
        for idx, line in enumerate(front_norm):
            if "VALIDA HASTA" in line:
                parsed = parse_spanish_date(line)
                if parsed is None and idx + 1 < len(front_norm):
                    parsed = parse_spanish_date(front_norm[idx + 1])
                if parsed:
                    expires_at = parsed
                    break

        for line in back_norm:
            if "NACIDO" in line or "NACIDA" in line:
                parsed = parse_spanish_date(line)
                if parsed:
                    birth_date = parsed
                    break
    else:
        # Formato biométrico: recolectar fechas después de etiquetas
        for idx, line in enumerate(front_norm):
            if "NACIMIENTO" in line:
                parsed = parse_spanish_date(line)
                if parsed is None and idx + 1 < len(front_norm):
                    parsed = parse_spanish_date(front_norm[idx + 1])
                if parsed:
                    birth_date = parsed

            if "EXPIRACION" in line or "VENCIMIENTO" in line:
                # En el CI biométrico, a veces EMISION y EXPIRACION aparecen juntos
                # seguidos de las 2 fechas (emisión primero, expiración segunda).
                window = front_norm[idx : idx + 4]
                found_dates = [
                    d for text in window if (d := parse_spanish_date(text)) is not None
                ]
                if found_dates:
                    # La fecha de expiración siempre es la más futura de la ventana
                    expires_at = max(found_dates)

    return birth_date, expires_at, mrz_detected, mrz_name


def _extract_full_name(
    front_norm: list[str],
    back_norm: list[str],
    format_type: str,
    mrz_name: str | None,
) -> str | None:
    if format_type == "LEGACY":
        for idx, line in enumerate(back_norm):
            if line in {"A:", "A"} and idx + 1 < len(back_norm):
                return back_norm[idx + 1]
            if line.startswith("A:") and len(line) > 3:
                return line[2:].strip()

    # Biométrico: NOMBRES + APELLIDOS en el anverso
    nombres: str | None = None
    apellidos: str | None = None
    for idx, line in enumerate(front_norm):
        if line.startswith("NOMBRES"):
            inline = line.split(":", 1)[1].strip() if ":" in line else ""
            if inline:
                nombres = inline
            elif idx + 1 < len(front_norm):
                nombres = front_norm[idx + 1]
        elif line.startswith("APELLIDOS"):
            inline = line.split(":", 1)[1].strip() if ":" in line else ""
            if inline:
                apellidos = inline
            elif idx + 1 < len(front_norm):
                apellidos = front_norm[idx + 1]

    if nombres and apellidos:
        return f"{nombres} {apellidos}".strip()
    if nombres or apellidos:
        return (nombres or apellidos or "").strip()

    return mrz_name


def parse_bolivian_ci(
    front_ocr: OcrResult,
    back_ocr: OcrResult,
    back_qr: QrResult | None = None,
) -> ParsedBolivianCi:
    front_norm = [strip_accents_upper(line.text) for line in front_ocr.lines]
    back_norm = [strip_accents_upper(line.text) for line in back_ocr.lines]
    all_lines: list[OcrLine] = [*front_ocr.lines, *back_ocr.lines]
    all_norm = [*front_norm, *back_norm]

    avg_conf = (
        sum(line.confidence for line in all_lines) / len(all_lines)
        if all_lines
        else 0.0
    )

    is_bolivian = _detect_is_bolivian_ci(all_norm)
    format_type = _detect_format(front_norm, back_norm)
    ci_number, ci_complement = _extract_ci_number(front_norm)
    issued_dept = _extract_issued_dept(front_norm)
    birth_date, expires_at, mrz_detected, mrz_name = _extract_dates_and_mrz(
        front_norm, back_norm, format_type
    )
    full_name = _extract_full_name(front_norm, back_norm, format_type, mrz_name)

    return ParsedBolivianCi(
        format_type=format_type,
        is_bolivian_ci=is_bolivian,
        ci_number=ci_number,
        ci_complement=ci_complement,
        issued_dept=issued_dept,
        full_name=full_name,
        expires_at=expires_at,
        birth_date=birth_date,
        mrz_detected=mrz_detected,
        qr_text=back_qr.decoded_text if (back_qr and back_qr.found) else None,
        average_confidence=avg_conf,
    )


def compute_name_similarity(expected_name: str, detected_name: str) -> float:
    """Compara dos nombres completos de forma insensible a tildes, mayúsculas y orden de tokens."""
    norm_expected = re.sub(r"[^A-Z0-9\s]", "", strip_accents_upper(expected_name))
    norm_detected = re.sub(r"[^A-Z0-9\s]", "", strip_accents_upper(detected_name))

    if not norm_expected or not norm_detected:
        return 0.0

    # 1. Comparación directa de cadenas
    direct_ratio = SequenceMatcher(None, norm_expected, norm_detected).ratio()

    # 2. Comparación ordenada por tokens (soporta "APELLIDOS NOMBRES" vs "NOMBRES APELLIDOS")
    exp_tokens = sorted(t for t in norm_expected.split() if len(t) > 1)
    det_tokens = sorted(t for t in norm_detected.split() if len(t) > 1)
    sorted_ratio = SequenceMatcher(
        None, " ".join(exp_tokens), " ".join(det_tokens)
    ).ratio()

    return max(direct_ratio, sorted_ratio)
