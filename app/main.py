"""FastAPI server for Bijli Buddy — keeps Gemini API calls strictly server-side."""

from __future__ import annotations

from typing import Any

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from app.config import STATIC_DIR, is_gemini_configured
from app.gemini_service import analyze_bill_image, generate_savings_advice, get_gemini_status
from app.sample_data import list_demo_bill_summaries

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB

app = FastAPI(
    title="Bijli Buddy API",
    description="Dual-theme glassmorphic Karachi/Pakistan home energy utility backend with Gemini Vision + Demo fallback.",
    version="1.1.0",
)


class SavingsAdviceRequest(BaseModel):
    appliances: list[dict[str, Any]] = Field(default_factory=list)
    monthly_kwh: float = 0.0
    estimated_bill_pkr: int = 0
    language: str = "en"


@app.get("/api/health")
def health_check() -> dict[str, Any]:
    """Safe health endpoint: never leaks the API key value."""
    return {
        "status": "ok",
        "service": "bijli-buddy",
        "gemini_configured": is_gemini_configured(),
        "mode_default": "live-with-demo-fallback" if is_gemini_configured() else "demo",
    }


@app.get("/api/gemini-status")
def gemini_status() -> dict[str, Any]:
    """Safe Gemini diagnostics endpoint (never exposes the key)."""
    return get_gemini_status()


@app.get("/api/demo-bills")
def demo_bills() -> dict[str, Any]:
    return {"bills": list_demo_bill_summaries()}


@app.post("/api/bill-analyze")
async def bill_analyze(
    file: UploadFile | None = File(default=None),
    demo_id: str | None = Form(default=None),
    language: str = Form(default="en"),
) -> JSONResponse:
    """Analyze an uploaded electricity bill photo with Gemini, or load a Demo sample bill."""
    lang = "roman-ur" if language == "roman-ur" else "en"

    if file is not None and file.filename:
        if file.content_type and not file.content_type.startswith("image/"):
            raise HTTPException(
                status_code=400,
                detail="Please upload an image file (JPG, PNG, or WebP) of your electricity bill.",
            )
        raw_bytes = await file.read()
        if len(raw_bytes) > MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=413,
                detail="Image is larger than 10 MB. Please upload a smaller photo.",
            )
        result = analyze_bill_image(
            image_bytes=raw_bytes,
            mime_type=file.content_type,
            filename=file.filename,
            demo_id=demo_id,
            language=lang,
        )
        return JSONResponse(content=result)

    result = analyze_bill_image(
        image_bytes=None,
        mime_type=None,
        filename=None,
        demo_id=demo_id,
        language=lang,
    )
    return JSONResponse(content=result)


@app.post("/api/savings-advice")
def savings_advice(payload: SavingsAdviceRequest) -> dict[str, Any]:
    lang = "roman-ur" if payload.language == "roman-ur" else "en"
    return generate_savings_advice(
        appliances=payload.appliances,
        monthly_kwh=payload.monthly_kwh,
        estimated_bill_pkr=payload.estimated_bill_pkr,
        language=lang,
    )


if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


@app.get("/")
def serve_index() -> FileResponse:
    return FileResponse(str(STATIC_DIR / "index.html"))


@app.get("/{full_path:path}")
def serve_spa_or_asset(full_path: str) -> FileResponse:
    candidate = (STATIC_DIR / full_path).resolve()
    if STATIC_DIR.resolve() in candidate.parents and candidate.is_file():
        return FileResponse(str(candidate))
    return FileResponse(str(STATIC_DIR / "index.html"))
