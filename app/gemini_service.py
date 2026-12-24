"""Server-side Gemini AI service with structured diagnostics & Demo fallback.

All Gemini API calls execute strictly on the backend. GEMINI_API_KEY is never
returned to clients or printed in logs.
"""

from __future__ import annotations

import io
import json
import re
from typing import Any

from PIL import Image, ImageOps

from app.config import GEMINI_MODEL, get_gemini_api_key, is_gemini_configured
from app.sample_data import get_demo_bill

# In-memory diagnostic snapshot (never contains secret values)
_runtime_status: dict[str, Any] = {
    "live_ready": None,  # None = not yet probed, True = last live call ok, False = last call failed
    "last_error_code": None,
    "model": GEMINI_MODEL,
}


def _sanitize_text(text: str) -> str:
    """Redact anything resembling the configured API key before logging or returning."""
    key = get_gemini_api_key()
    out = text or ""
    if key and len(key) >= 8:
        out = out.replace(key, "[REDACTED_KEY]")
    return out


def _log_gemini(message: str) -> None:
    print(f"[bijli-buddy][gemini] {_sanitize_text(message)}", flush=True)


def get_gemini_status() -> dict[str, Any]:
    """Return safe runtime status for /api/gemini-status (never exposes the key)."""
    return {
        "configured": is_gemini_configured(),
        "live_ready": _runtime_status["live_ready"],
        "model": _runtime_status["model"],
        "last_error_code": _runtime_status["last_error_code"],
    }


def _detect_mime_from_bytes(raw_bytes: bytes, fallback: str | None) -> str:
    if raw_bytes.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if raw_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if raw_bytes.startswith(b"RIFF") and raw_bytes[8:12] == b"WEBP":
        return "image/webp"
    if raw_bytes.startswith(b"GIF8"):
        return "image/gif"
    return fallback if fallback and fallback.startswith("image/") else "image/jpeg"


def _prepare_image_bytes(raw_bytes: bytes, mime_type: str | None) -> tuple[bytes, str]:
    """Detect real MIME, fix EXIF orientation, resize max 1600px, and compress to JPEG."""
    detected_mime = _detect_mime_from_bytes(raw_bytes, mime_type)
    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            fmt = (img.format or "").upper()
            if fmt:
                detected_mime = {
                    "JPEG": "image/jpeg",
                    "JPG": "image/jpeg",
                    "PNG": "image/png",
                    "WEBP": "image/webp",
                    "GIF": "image/gif",
                }.get(fmt, detected_mime)
            img = ImageOps.exif_transpose(img)
            if img.mode in ("RGBA", "P", "LA"):
                background = Image.new("RGB", img.size, (255, 255, 255))
                alpha = img.split()[-1] if "A" in img.mode else None
                background.paste(img.convert("RGBA"), mask=alpha)
                img = background
            elif img.mode != "RGB":
                img = img.convert("RGB")
            max_side = 1600
            if max(img.size) > max_side:
                img.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
            out = io.BytesIO()
            img.save(out, format="JPEG", quality=84, optimize=True)
            compressed = out.getvalue()
            _log_gemini(f"Prepared image: input={detected_mime} {len(raw_bytes)}B -> image/jpeg {len(compressed)}B ({img.size[0]}x{img.size[1]})")
            return compressed, "image/jpeg"
    except Exception as img_exc:
        _log_gemini(f"Pillow preprocessing skipped ({type(img_exc).__name__}): sending raw {detected_mime} ({len(raw_bytes)}B)")
        return raw_bytes, detected_mime


def _extract_json_block(text: str) -> dict[str, Any]:
    cleaned = text.strip()
    fence_match = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", cleaned, flags=re.DOTALL)
    if fence_match:
        cleaned = fence_match.group(1).strip()
    else:
        brace_start = cleaned.find("{")
        brace_end = cleaned.rfind("}")
        if brace_start != -1 and brace_end != -1 and brace_end > brace_start:
            cleaned = cleaned[brace_start : brace_end + 1]
    return json.loads(cleaned)


def _classify_exception(exc: Exception) -> tuple[str, str]:
    """Return (error_code, user_friendly_reason) without exposing sensitive details."""
    status_code = getattr(exc, "code", None) or getattr(exc, "status_code", None)
    raw_msg = _sanitize_text(str(exc))
    low = raw_msg.lower()

    if status_code == 401 or "api_key_invalid" in low or "invalid api key" in low or "unauthenticated" in low or "credentials" in low:
        return "401_INVALID_KEY", "Invalid or unrecognized API key — check GEMINI_API_KEY in .env (fallback active)."
    if status_code == 403 or "permission" in low or "access denied" in low:
        return "403_PERMISSION", "API key lacks Gemini API permission or billing access (fallback active)."
    if status_code == 429 or "quota" in low or "resource_exhausted" in low or "rate limit" in low:
        return "429_QUOTA", "Gemini quota or rate limit reached (fallback active)."
    if status_code == 404 or "not found" in low or "not supported" in low:
        return "404_MODEL", f"Model '{GEMINI_MODEL}' unavailable on this endpoint (fallback active)."
    if any(k in low for k in ("timeout", "timed out", "connect", "dns", "network", "getaddrinfo", "name or service", "unreachable")):
        return "NETWORK_ERROR", "Network unreachable from server — running offline Demo Reader."
    if isinstance(exc, json.JSONDecodeError):
        return "PARSE_ERROR", "Gemini returned an unreadable response format (fallback active)."
    if status_code:
        return f"HTTP_{status_code}", f"Gemini API returned HTTP {status_code} (fallback active)."
    return type(exc).__name__.upper(), "Live Gemini scan unavailable right now (fallback active)."


def _normalize_bill_payload(raw: dict[str, Any], language: str) -> dict[str, Any]:
    fallback = get_demo_bill("ke-gulshan-high")

    def _num(val: Any, default: int = 0) -> int:
        if val is None:
            return default
        if isinstance(val, (int, float)):
            return int(round(val))
        digits = re.sub(r"[^\d.-]", "", str(val))
        try:
            return int(round(float(digits)))
        except ValueError:
            return default

    raw_breakdown = raw.get("breakdown")
    breakdown: list[dict[str, Any]] = []
    if isinstance(raw_breakdown, list):
        for item in raw_breakdown[:8]:
            if isinstance(item, dict) and item.get("label"):
                breakdown.append(
                    {
                        "label": str(item["label"])[:80],
                        "amount_pkr": _num(item.get("amount_pkr"), 0),
                    }
                )

    explanations = raw.get("explanations") if isinstance(raw.get("explanations"), dict) else {}

    def _norm_lang(lang_key: str) -> dict[str, Any]:
        node = explanations.get(lang_key) if isinstance(explanations.get(lang_key), dict) else {}
        fb_node = fallback["explanations"][lang_key]
        actions = node.get("quick_actions")
        if not isinstance(actions, list) or not actions:
            actions = fb_node["quick_actions"]
        return {
            "summary": str(node.get("summary") or fb_node["summary"]).strip(),
            "why_high": str(node.get("why_high") or fb_node["why_high"]).strip(),
            "quick_actions": [str(a).strip() for a in actions[:4] if str(a).strip()],
        }

    return {
        "provider": str(raw.get("provider") or "Unknown DISCO / K-Electric").strip(),
        "consumer_ref": str(raw.get("consumer_ref") or "Not clearly visible").strip(),
        "account_no": str(raw.get("account_no") or "—").strip(),
        "billing_month": str(raw.get("billing_month") or "Not visible").strip(),
        "units_consumed": _num(raw.get("units_consumed"), 0),
        "tariff_category": str(raw.get("tariff_category") or "Residential").strip(),
        "slab_label": str(raw.get("slab_label") or "Estimated from units").strip(),
        "due_date": str(raw.get("due_date") or "Check paper bill").strip(),
        "payable_within_due_date": _num(raw.get("payable_within_due_date"), 0),
        "payable_after_due_date": _num(raw.get("payable_after_due_date"), 0),
        "breakdown": breakdown,
        "peak_offpeak_note": str(raw.get("peak_offpeak_note") or "").strip(),
        "explanations": {
            "en": _norm_lang("en"),
            "roman-ur": _norm_lang("roman-ur"),
        },
        "preferred_language": language if language in ("en", "roman-ur") else "en",
    }


def _demo_bill_response(
    demo_id: str | None,
    language: str,
    reason: str,
    error_code: str | None = None,
    filename: str | None = None,
    triggered_by_fallback: bool = False,
) -> dict[str, Any]:
    bill = get_demo_bill(demo_id)
    data = {
        "provider": bill["provider"],
        "consumer_ref": bill["consumer_ref"],
        "account_no": bill["account_no"],
        "billing_month": bill["billing_month"],
        "units_consumed": bill["units_consumed"],
        "tariff_category": bill["tariff_category"],
        "slab_label": bill["slab_label"],
        "due_date": bill["due_date"],
        "payable_within_due_date": bill["payable_within_due_date"],
        "payable_after_due_date": bill["payable_after_due_date"],
        "breakdown": bill["breakdown"],
        "peak_offpeak_note": bill["peak_offpeak_note"],
        "explanations": bill["explanations"],
        "preferred_language": language if language in ("en", "roman-ur") else "en",
    }
    return {
        "mode": "demo",
        "model": GEMINI_MODEL,
        "reason": reason,
        "error_code": error_code,
        "triggered_by_fallback": triggered_by_fallback,
        "source_filename": filename or bill["label"],
        "data": data,
    }


BILL_EXTRACTION_PROMPT = """You are Bijli Buddy, an expert Pakistani electricity bill reader (K-Electric, LESCO, IESCO, MEPCO, PESCO, FESCO, HESCO, SEPCO, GEPCO, QESCO).
Carefully inspect the uploaded electricity bill image and extract key fields.
Return ONLY valid JSON with this exact structure (use null or 0 only if truly unreadable; never invent fake consumer numbers when readable):
{
  "provider": "string (e.g., K-Electric, LESCO, IESCO)",
  "consumer_ref": "string (Reference No. or Consumer No.)",
  "account_no": "string (Account No. if visible, else '-')",
  "billing_month": "string (e.g., June 2026)",
  "units_consumed": integer,
  "tariff_category": "string (e.g., A1-R Residential Protected/Non-Protected)",
  "slab_label": "string (e.g., 301 - 400 units)",
  "due_date": "string (e.g., 18 Jul 2026)",
  "payable_within_due_date": integer (PKR amount),
  "payable_after_due_date": integer (PKR amount),
  "breakdown": [
    {"label": "Energy Charges", "amount_pkr": integer}
  ],
  "peak_offpeak_note": "string (brief note on ToU meter, protected 200-unit status, or taxes)",
  "explanations": {
    "en": {
      "summary": "2 crisp plain-English sentences explaining this bill.",
      "why_high": "1-2 sentences highlighting the biggest driver (slab, FCA, AC load, or late fee).",
      "quick_actions": ["3 practical Karachi/Pakistan home saving actions"]
    },
    "roman-ur": {
      "summary": "2 crisp plain Roman Urdu sentences explaining this bill naturally.",
      "why_high": "1-2 sentences in Roman Urdu highlighting why the bill is high.",
      "quick_actions": ["3 practical tips in natural Roman Urdu"]
    }
  }
}
"""


def analyze_bill_image(
    image_bytes: bytes | None,
    mime_type: str | None,
    filename: str | None = None,
    demo_id: str | None = None,
    language: str = "en",
) -> dict[str, Any]:
    """Analyze an uploaded bill image using Gemini 2.5 Flash on the backend, with clear diagnostics."""
    if not image_bytes:
        return _demo_bill_response(
            demo_id=demo_id,
            language=language,
            reason="Sample bill loaded in Demo Mode (zero API quota used).",
            error_code=None,
            filename=filename,
            triggered_by_fallback=False,
        )

    api_key = get_gemini_api_key()
    if not is_gemini_configured():
        _runtime_status.update({"live_ready": False, "last_error_code": "MISSING_KEY"})
        _log_gemini("Fallback: GEMINI_API_KEY is missing or placeholder in .env")
        return _demo_bill_response(
            demo_id=demo_id,
            language=language,
            reason="GEMINI_API_KEY is missing in .env — showing Demo / Offline Reader.",
            error_code="MISSING_KEY",
            filename=filename,
            triggered_by_fallback=True,
        )

    clean_bytes, clean_mime = _prepare_image_bytes(image_bytes, mime_type)
    model_name = GEMINI_MODEL or "gemini-2.5-flash"

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=api_key)
        _log_gemini(f"Calling model={model_name} file='{filename}' ({len(clean_bytes)}B {clean_mime})")

        response = client.models.generate_content(
            model=model_name,
            contents=[
                types.Part.from_bytes(data=clean_bytes, mime_type=clean_mime),
                BILL_EXTRACTION_PROMPT,
            ],
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.1,
            ),
        )
        raw_text = (getattr(response, "text", None) or "").strip()
        if not raw_text:
            raise ValueError("Empty response text returned by Gemini model.")
        parsed = _extract_json_block(raw_text)
        normalized = _normalize_bill_payload(parsed, language)
        _runtime_status.update({"live_ready": True, "last_error_code": None, "model": model_name})
        _log_gemini(f"SUCCESS model={model_name} provider='{normalized['provider']}' units={normalized['units_consumed']}")
        return {
            "mode": "live",
            "model": model_name,
            "reason": f"Extracted live via Gemini ({model_name}).",
            "error_code": None,
            "triggered_by_fallback": False,
            "source_filename": filename or "uploaded-bill.jpg",
            "data": normalized,
        }
    except Exception as exc:
        err_code, friendly = _classify_exception(exc)
        truncated = _sanitize_text(str(exc)).replace("\n", " ")[:260]
        status_attr = getattr(exc, "code", None) or getattr(exc, "status_code", None) or "n/a"
        _log_gemini(
            f"FAILED model={model_name} status={status_attr} code={err_code} "
            f"type={type(exc).__name__} error='{truncated}'"
        )
        _runtime_status.update({"live_ready": False, "last_error_code": err_code, "model": model_name})
        return _demo_bill_response(
            demo_id=demo_id,
            language=language,
            reason=friendly,
            error_code=err_code,
            filename=filename,
            triggered_by_fallback=True,
        )


def generate_savings_advice(
    appliances: list[dict[str, Any]],
    monthly_kwh: float,
    estimated_bill_pkr: int,
    language: str = "en",
) -> dict[str, Any]:
    """Optional server-side Gemini coaching note with deterministic offline fallback."""
    sorted_apps = sorted(
        [a for a in appliances if a.get("enabled", True)],
        key=lambda a: float(a.get("kwh", 0)),
        reverse=True,
    )
    top_app = sorted_apps[0]["name"] if sorted_apps else "cooling"
    top_kwh = round(float(sorted_apps[0].get("kwh", 0)), 1) if sorted_apps else 0

    if language == "roman-ur":
        demo_note = (
            f"Aapke ghar ka sab se bara bijli kharch '{top_app}' hai (~{top_kwh} units/mahina). "
            f"Kul {round(monthly_kwh)} units par estimated bill Rs. {estimated_bill_pkr:,} banta hai — "
            "neeche di gayi top 2 changes apply karein aur foran PKR bachat dekhein."
        )
    else:
        demo_note = (
            f"Your biggest electricity driver is '{top_app}' (~{top_kwh} units/month). "
            f"At ~{round(monthly_kwh)} kWh your estimated bill is Rs. {estimated_bill_pkr:,} — "
            "toggle the top 2 ranked actions below to simulate immediate PKR savings."
        )

    api_key = get_gemini_api_key()
    if not is_gemini_configured():
        return {"mode": "demo", "model": GEMINI_MODEL, "error_code": "MISSING_KEY", "advice": demo_note}

    summary_lines = [
        f"- {a.get('name')} x{a.get('qty', 1)}: {a.get('watts')}W, {a.get('hours')}h/day (~{round(float(a.get('kwh', 0)), 1)} kWh/mo)"
        for a in sorted_apps[:8]
    ]
    lang_label = "natural Roman Urdu" if language == "roman-ur" else "crisp plain English"
    prompt = (
        f"You are Bijli Buddy for a household in Karachi, Pakistan.\n"
        f"Estimated monthly usage: {round(monthly_kwh)} kWh, bill: PKR {estimated_bill_pkr}.\n"
        f"Active appliances:\n" + "\n".join(summary_lines) + "\n\n"
        f"Write ONE punchy 2-sentence energy-saving coaching insight in {lang_label}. "
        f"Focus on the highest-impact slab or cooling/peak-hour change. No markdown bullets."
    )

    try:
        from google import genai

        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt,
        )
        text = (getattr(response, "text", None) or "").strip()
        if text:
            _runtime_status.update({"live_ready": True, "last_error_code": None, "model": GEMINI_MODEL})
            _log_gemini(f"SUCCESS advice model={GEMINI_MODEL} len={len(text)}")
            return {"mode": "live", "model": GEMINI_MODEL, "error_code": None, "advice": text}
    except Exception as exc:
        err_code, _ = _classify_exception(exc)
        truncated = _sanitize_text(str(exc)).replace("\n", " ")[:220]
        _log_gemini(f"FAILED advice model={GEMINI_MODEL} code={err_code} type={type(exc).__name__} error='{truncated}'")
        _runtime_status.update({"live_ready": False, "last_error_code": err_code, "model": GEMINI_MODEL})
        return {"mode": "demo", "model": GEMINI_MODEL, "error_code": err_code, "advice": demo_note}

    return {"mode": "demo", "model": GEMINI_MODEL, "error_code": "EMPTY_RESPONSE", "advice": demo_note}
