"""Best-effort official scheme webpage scraping helpers."""

from __future__ import annotations

from datetime import datetime
from html.parser import HTMLParser
from typing import Any
from urllib.parse import urlparse

import httpx
from cachetools import TTLCache


SCHEME_PAGE_CACHE: TTLCache[str, dict[str, Any]] = TTLCache(maxsize=64, ttl=3600)


def _normalize_whitespace(value: str) -> str:
    return " ".join(value.split()).strip()


class _SchemePageParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.title: str = ""
        self.description: str = ""
        self.canonical_url: str = ""
        self.headings: list[str] = []
        self.links: list[dict[str, str]] = []
        self.text_chunks: list[str] = []
        self._current_tag: str | None = None
        self._buffer: list[str] = []

    def handle_starttag(self, tag: str, attrs):
        tag = tag.lower()
        attributes = {key.lower(): (value or "").strip() for key, value in attrs}

        if tag == "meta":
            name = attributes.get("name", "").lower()
            property_name = attributes.get("property", "").lower()
            content = _normalize_whitespace(attributes.get("content", ""))
            if not content:
                return
            if name == "description" and not self.description:
                self.description = content
            elif property_name in {"og:description", "twitter:description"} and not self.description:
                self.description = content
            elif property_name in {"og:title", "twitter:title"} and not self.title:
                self.title = content
        elif tag == "link":
            rel = attributes.get("rel", "").lower()
            href = attributes.get("href", "")
            if rel == "canonical" and href:
                self.canonical_url = href
            elif href and rel in {"alternate", "noopener", "noreferrer"}:
                self.links.append({"href": href, "rel": rel})
        elif tag in {"title", "h1", "h2", "h3", "p", "li"}:
            self._current_tag = tag
            self._buffer = []

    def handle_endtag(self, tag: str):
        tag = tag.lower()
        if self._current_tag == tag:
            content = _normalize_whitespace("".join(self._buffer))
            if content:
                if tag == "title" and not self.title:
                    self.title = content
                elif tag in {"h1", "h2", "h3"}:
                    self.headings.append(content)
                else:
                    self.text_chunks.append(content)
            self._current_tag = None
            self._buffer = []

    def handle_data(self, data: str):
        if self._current_tag:
            self._buffer.append(data)


def _build_excerpt(parser: _SchemePageParser) -> str:
    parts = parser.text_chunks[:8]
    if parser.headings:
        parts = parser.headings[:4] + parts
    return _normalize_whitespace(" ".join(parts))[:1600]


def get_scheme_page_snapshot(url: str, force_refresh: bool = False) -> dict[str, Any] | None:
    normalized_url = (url or "").strip()
    if not normalized_url:
        return None

    parsed_url = urlparse(normalized_url)
    if parsed_url.scheme not in {"http", "https"}:
        return None

    cache_key = normalized_url.lower()
    if not force_refresh and cache_key in SCHEME_PAGE_CACHE:
        return SCHEME_PAGE_CACHE[cache_key]

    try:
        with httpx.Client(timeout=httpx.Timeout(12.0, connect=5.0), follow_redirects=True) as client:
            response = client.get(normalized_url)
            response.raise_for_status()
    except httpx.HTTPError:
        return None

    parser = _SchemePageParser()
    parser.feed(response.text)
    parser.close()

    final_url = str(response.url)
    final_domain = urlparse(final_url).netloc
    snapshot = {
        "source_url": normalized_url,
        "final_url": final_url,
        "domain": final_domain,
        "title": parser.title or final_domain,
        "description": parser.description,
        "canonical_url": parser.canonical_url or final_url,
        "headings": parser.headings[:10],
        "links": parser.links[:20],
        "excerpt": _build_excerpt(parser),
        "content_type": response.headers.get("content-type", ""),
        "status_code": response.status_code,
        "fetched_at": datetime.utcnow().isoformat() + "Z",
    }
    SCHEME_PAGE_CACHE[cache_key] = snapshot
    return snapshot


def build_scheme_page_context(snapshot: dict[str, Any] | None) -> str:
    if not snapshot:
        return ""

    heading_block = ", ".join(snapshot.get("headings", [])[:4])
    if heading_block:
        heading_block = f"Headings: {heading_block}\n"

    description = snapshot.get("description") or ""
    if description:
        description = f"Description: {description}\n"

    excerpt = snapshot.get("excerpt") or ""
    if excerpt:
        excerpt = f"Excerpt: {excerpt}\n"

    return (
        f"Official page title: {snapshot.get('title', '')}\n"
        f"Official URL: {snapshot.get('canonical_url') or snapshot.get('final_url') or snapshot.get('source_url') or ''}\n"
        f"{description}"
        f"{heading_block}"
        f"{excerpt}"
    ).strip()
