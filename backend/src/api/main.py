"""FastAPI backend for JanSahayak AI."""

from __future__ import annotations

import io
import asyncio
import re
import sys
from pathlib import Path
from typing import Any, Optional
from datetime import datetime
from email.utils import parsedate_to_datetime
from xml.etree import ElementTree

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import httpx
from cachetools import TTLCache

BACKEND_DIR = Path(__file__).resolve().parents[2]
ROOT_DIR = Path(__file__).resolve().parents[3]

if str(BACKEND_DIR) not in sys.path:
    # Prefer backend-local modules (including backend/ai) for deployed/runtime consistency.
    sys.path.insert(0, str(BACKEND_DIR))

if str(ROOT_DIR) not in sys.path:
    sys.path.append(str(ROOT_DIR))

from src.config import get_settings
from ai.engine import analyze_user_profile, get_llm_runtime_status, get_scheme_catalog, get_scheme_page_snapshot_for_url, simplify_document, translate_text


settings = get_settings()

OFFICIAL_UPDATE_SOURCES: list[dict[str, str]] = [
    {
        "id": "mygov",
        "name": "MyGov India",
        "url": "https://www.mygov.in/feed/",
        "type": "rss",
    },
    {
        "id": "pmindia",
        "name": "PM India Updates",
        "url": "https://www.pmindia.gov.in/en/news_updates/feed/",
        "type": "rss",
    },
    {
        "id": "pib",
        "name": "Press Information Bureau",
        "url": "https://pib.gov.in/PressReleaseRSS.aspx",
        "type": "rss",
    },
]

LIVE_SOURCE_TTL_SECONDS = 300
OFFICIAL_RESOURCE_CACHE: TTLCache[str, dict[str, Any]] = TTLCache(maxsize=8, ttl=LIVE_SOURCE_TTL_SECONDS)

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


class SchemeScrapeRequest(BaseModel):
    scheme_id: Optional[str] = None
    url: Optional[str] = None
    force_refresh: bool = False


def _strip_markup(value: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", value or "")).strip()


def _safe_published_at(value: str | None) -> str | None:
    if not value:
        return None

    raw_value = value.strip()
    if not raw_value:
        return None

    try:
        return parsedate_to_datetime(raw_value).isoformat()
    except (TypeError, ValueError):
        pass

    try:
        return datetime.fromisoformat(raw_value.replace("Z", "+00:00")).isoformat()
    except ValueError:
        return None


def _get_rss_item_data(item: ElementTree.Element) -> dict[str, str | None]:
    title = _strip_markup(item.findtext("title") or "")
    link = (item.findtext("link") or "").strip()
    summary = _strip_markup(item.findtext("description") or item.findtext("content") or "")
    published = _safe_published_at(item.findtext("pubDate") or item.findtext("date"))
    return {
        "title": title,
        "link": link,
        "summary": summary,
        "published_at": published,
    }


def _get_atom_entry_data(entry: ElementTree.Element) -> dict[str, str | None]:
    title = ""
    summary = ""
    link = ""
    published = None

    for child in list(entry):
        tag_name = child.tag.split("}")[-1].lower()
        text_value = _strip_markup(child.text or "")
        if tag_name == "title" and text_value:
            title = text_value
        elif tag_name in {"summary", "content"} and text_value:
            summary = text_value
        elif tag_name in {"published", "updated", "date"}:
            published = _safe_published_at(text_value)
        elif tag_name == "link":
            href = (child.attrib.get("href") or child.attrib.get("url") or "").strip()
            if href:
                link = href

    return {
        "title": title,
        "link": link,
        "summary": summary,
        "published_at": published,
    }


def _parse_feed_payload(source: dict[str, str], payload: str, per_source_limit: int) -> list[dict[str, Any]]:
    root = ElementTree.fromstring(payload)
    items: list[dict[str, Any]] = []

    rss_items = root.findall(".//item")
    if rss_items:
        for item in rss_items[:per_source_limit]:
            parsed = _get_rss_item_data(item)
            if not parsed["title"] or not parsed["link"]:
                continue
            items.append(
                {
                    "source_id": source["id"],
                    "source_name": source["name"],
                    "source_url": source["url"],
                    "title": parsed["title"],
                    "summary": parsed["summary"],
                    "link": parsed["link"],
                    "published_at": parsed["published_at"],
                }
            )
        return items

    atom_entries = root.findall(".//{*}entry")
    for entry in atom_entries[:per_source_limit]:
        parsed = _get_atom_entry_data(entry)
        if not parsed["title"] or not parsed["link"]:
            continue
        items.append(
            {
                "source_id": source["id"],
                "source_name": source["name"],
                "source_url": source["url"],
                "title": parsed["title"],
                "summary": parsed["summary"],
                "link": parsed["link"],
                "published_at": parsed["published_at"],
            }
        )

    return items


async def _fetch_source_updates(
    client: httpx.AsyncClient,
    source: dict[str, str],
    per_source_limit: int,
) -> tuple[list[dict[str, Any]], str | None]:
    try:
        response = await client.get(source["url"], follow_redirects=True)
        response.raise_for_status()
        parsed_items = _parse_feed_payload(source, response.text, per_source_limit)
        return parsed_items, None
    except (httpx.HTTPError, ElementTree.ParseError) as exception:
        return [], f"{source['name']}: {exception}"


async def _collect_official_resources(force_refresh: bool = False) -> dict[str, Any]:
    cache_key = "official-resources"
    if not force_refresh and cache_key in OFFICIAL_RESOURCE_CACHE:
        return OFFICIAL_RESOURCE_CACHE[cache_key]

    async with httpx.AsyncClient(timeout=httpx.Timeout(10.0, connect=5.0)) as client:
        tasks = [_fetch_source_updates(client, source, per_source_limit=16) for source in OFFICIAL_UPDATE_SOURCES]
        collected = await asyncio.gather(*tasks)

    items: list[dict[str, Any]] = []
    errors: list[str] = []

    for source_items, source_error in collected:
        items.extend(source_items)
        if source_error:
            errors.append(source_error)

    items.sort(key=lambda entry: entry.get("published_at") or "", reverse=True)

    payload = {
        "items": items,
        "sources": OFFICIAL_UPDATE_SOURCES,
        "fetched_at": datetime.utcnow().isoformat() + "Z",
        "errors": errors,
        "total_items": len(items),
        "ttl_seconds": LIVE_SOURCE_TTL_SECONDS,
    }
    OFFICIAL_RESOURCE_CACHE[cache_key] = payload
    return payload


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
    llm_status = get_llm_runtime_status()
    return {
        "name": settings.app_name,
        "status": "ready",
        "mode": "production",
        "schemes_loaded": len(get_scheme_catalog()),
        "live_sources": len(OFFICIAL_UPDATE_SOURCES),
        "ai": llm_status,
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


@app.get("/health")
async def health_check() -> dict[str, Any]:
    llm_status = get_llm_runtime_status()
    engine_name = f'{llm_status["llm_provider"]}+deterministic' if llm_status["llm_enabled"] else "deterministic-rule-based"
    return {
        "status": "healthy",
        "catalog_available": settings.scheme_catalog_path.exists(),
        "catalog_size": len(get_scheme_catalog()),
        "engine": engine_name,
        "live_sources": len(OFFICIAL_UPDATE_SOURCES),
        "ai": llm_status,
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


@app.get("/schemes")
async def list_schemes(force_refresh: bool = False) -> dict[str, Any]:
    payload = await _collect_official_resources(force_refresh=force_refresh)
    schemes = get_scheme_catalog()
    return {
        "schemes": schemes,
        "live_updates": payload["items"],
        "sources": payload["sources"],
        "fetched_at": payload["fetched_at"],
        "errors": payload["errors"],
        "catalog_size": len(schemes),
        "live_update_count": len(payload["items"]),
        "source_count": len(payload["sources"]),
        "refresh_interval_seconds": payload["ttl_seconds"],
        "query": "",
    }


@app.get("/official-resources")
async def official_resources(
    query: str = "",
    limit: int = 30,
    force_refresh: bool = False,
) -> dict[str, Any]:
    safe_limit = max(1, min(limit, 100))
    normalized_query = query.strip().lower()

    payload = await _collect_official_resources(force_refresh=force_refresh)
    items = payload["items"]

    if normalized_query:
        items = [
            item
            for item in items
            if normalized_query in item.get("title", "").lower()
            or normalized_query in item.get("summary", "").lower()
            or normalized_query in item.get("source_name", "").lower()
        ]

    return {
        "items": items[:safe_limit],
        "sources": payload["sources"],
        "fetched_at": payload["fetched_at"],
        "errors": payload["errors"],
        "total_items": len(items),
        "query": query,
    }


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


@app.post("/scheme-scrape")
async def scheme_scrape(request: SchemeScrapeRequest) -> dict[str, Any]:
    catalog = get_scheme_catalog()
    scheme = None

    if request.scheme_id:
        scheme = next((item for item in catalog if item.get("id") == request.scheme_id), None)

    target_url = request.url or (scheme.get("official_link") if scheme else None)
    if not target_url:
        raise HTTPException(status_code=400, detail="Provide a scheme_id or url to scrape.")

    snapshot = get_scheme_page_snapshot_for_url(target_url, force_refresh=request.force_refresh)
    if not snapshot:
        raise HTTPException(status_code=502, detail="Unable to scrape the official scheme page.")

    return {
        "scheme_id": scheme.get("id") if scheme else request.scheme_id,
        "scheme_name": scheme.get("name") if scheme else None,
        "official_link": target_url,
        "snapshot": snapshot,
    }