"""Server-side configuration loader. Never exposes secrets to clients."""

from pathlib import Path
import os
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
ENV_PATH = BASE_DIR / ".env"

load_dotenv(dotenv_path=ENV_PATH, override=False)


def _clean_secret(value: str | None) -> str:
    if not value:
        return ""
    cleaned = value.strip()
    if (cleaned.startswith("<") and cleaned.endswith(">")) or (
        cleaned.startswith('"') and cleaned.endswith('"')
    ) or (
        cleaned.startswith("'") and cleaned.endswith("'")
    ):
        cleaned = cleaned[1:-1].strip()
    return cleaned


def get_gemini_api_key() -> str:
    """Read and normalize GEMINI_API_KEY (strips quotes/angle brackets/whitespace)."""
    return _clean_secret(os.getenv("GEMINI_API_KEY"))


GEMINI_API_KEY: str = get_gemini_api_key()
GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash"
PORT: int = int(os.getenv("PORT", "8000"))

STATIC_DIR = BASE_DIR / "static"


def is_gemini_configured() -> bool:
    key = get_gemini_api_key()
    return bool(key and len(key) >= 16 and key != "your_gemini_api_key_here")
