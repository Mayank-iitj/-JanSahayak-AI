"""FastAPI backend for JanSahayak AI."""

from __future__ import annotations

import io
import sys
from pathlib import Path
from typing import Any, Optional
from datetime import datetime

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

ROOT_DIR = Path(__file__).resolve().parents[3]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from src.config import get_settings
from ai.engine import analyze_user_profile, get_scheme_catalog, simplify_document, translate_text


settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    description="Production-grade AI assistant for government scheme discovery and document simplification.",
    version=settings.app_version,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class UserProfileRequest(BaseModel):
    age: int = Field(..., ge=0, le=120)
    income: int = Field(..., ge=0)
    occupation: str = Field(..., min_length=1)
    state: str = Field(..., min_length=1)
    category: Optional[str] = None
    language: str = Field(default="en")


class TranslateRequest(BaseModel):
    text: str = Field(..., min_length=1)
    target_language: str = Field(default="en")


def _extract_pdf_text(file_bytes: bytes) -> str:
    from pypdf import PdfReader

    reader = PdfReader(io.BytesIO(file_bytes))
    pages: list[str] = []
    for page in reader.pages:
        pages.append(page.extract_text() or "")
    return "\n".join(pages).strip()


async def _read_uploaded_text(file: UploadFile) -> str:
    content = await file.read()
    suffix = Path(file.filename or "").suffix.lower()
    content_type = (file.content_type or "").lower()

    if suffix == ".pdf" or "pdf" in content_type:
        return _extract_pdf_text(content)

    try:
        return content.decode("utf-8")
    except UnicodeDecodeError:
        return content.decode("latin-1", errors="ignore")


@app.get("/")
async def root() -> dict[str, Any]:
    return {
        "name": settings.app_name,
        "status": "ready",
        "mode": "production",
        "schemes_loaded": len(get_scheme_catalog()),
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


@app.get("/health")
async def health_check() -> dict[str, Any]:
    return {
        "status": "healthy",
        "catalog_available": settings.scheme_catalog_path.exists(),
        "catalog_size": len(get_scheme_catalog()),
        "engine": "deterministic-rule-based",
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


@app.get("/schemes")
async def list_schemes() -> dict[str, Any]:
    return {"schemes": get_scheme_catalog()}


@app.post("/analyze-user")
async def analyze_user(profile: UserProfileRequest) -> dict[str, Any]:
    result = analyze_user_profile(profile.model_dump())
    result["request"] = profile.model_dump()
    return result


@app.post("/simplify-doc")
async def simplify_doc(
    text: Optional[str] = Form(default=None),
    language: str = Form(default="en"),
    file: Optional[UploadFile] = File(default=None),
) -> dict[str, Any]:
    extracted_text = text.strip() if text else ""
    if file is not None:
        extracted_text = (await _read_uploaded_text(file)).strip()

    if not extracted_text:
        raise HTTPException(status_code=400, detail="Provide text or upload a PDF/document.")

    return simplify_document(extracted_text, language=language)


@app.post("/translate")
async def translate(request: TranslateRequest) -> dict[str, Any]:
    return translate_text(request.text, request.target_language)