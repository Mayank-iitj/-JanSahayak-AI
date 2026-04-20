"""Deterministic reasoning helpers for JanSahayak AI."""

from __future__ import annotations

from functools import lru_cache
import json
import os
import re
from pathlib import Path
from typing import Any

import httpx

from .prompts import ELIGIBILITY_PROMPT_TEMPLATE, SCHEME_SCRAPE_PROMPT_TEMPLATE, SIMPLIFICATION_PROMPT_TEMPLATE, TRANSLATION_PROMPT_TEMPLATE
from .scraper import build_scheme_page_context, get_scheme_page_snapshot


ROOT_DIR = Path(__file__).resolve().parent.parent
SCHEME_PATH = ROOT_DIR / "data" / "schemes.json"


LANGUAGE_ALIASES = {
    "english": "en",
    "en": "en",
    "hindi": "hi",
    "hi": "hi",
    "hinglish": "hinglish",
}


HEADING_COPY = {
    "en": {"summary": "Summary", "actions": "Actions", "warnings": "Warnings", "why": "Why you qualify"},
    "hi": {"summary": "सारांश", "actions": "कदम", "warnings": "चेतावनी", "why": "आप क्यों योग्य हैं"},
    "hinglish": {"summary": "Summary", "actions": "Next steps", "warnings": "Important notes", "why": "Aap kyon qualify karte hain"},
}


COMMON_TRANSLATIONS = {
    "hi": {
        "scheme": "योजना",
        "benefit": "लाभ",
        "application": "आवेदन",
        "documents": "दस्तावेज़",
        "eligible": "योग्य",
        "student": "छात्र",
        "income": "आय",
        "state": "राज्य",
        "family": "परिवार",
        "simple": "सरल",
    },
    "hinglish": {
        "scheme": "scheme",
        "benefit": "benefit",
        "application": "application",
        "documents": "documents",
        "eligible": "eligible",
        "student": "student",
        "income": "income",
        "state": "state",
        "family": "family",
        "simple": "simple",
    },
}


GEMMA_ENDPOINT = (os.getenv("JANSAHAYAK_GEMMA_ENDPOINT") or "").strip()
GEMMA_API_KEY = (os.getenv("JANSAHAYAK_GEMMA_API_KEY") or "").strip()
GEMMA_MODEL = (os.getenv("JANSAHAYAK_GEMMA_MODEL") or "gemma4").strip()
GROQ_API_KEY = (os.getenv("JANSAHAYAK_GROQ_API_KEY") or "").strip()
GROQ_MODEL = (os.getenv("JANSAHAYAK_GROQ_MODEL") or "llama-3.3-70b-versatile").strip()
GROQ_TIMEOUT_SECONDS = float(os.getenv("JANSAHAYAK_GROQ_TIMEOUT_SECONDS", "25"))
GEMMA_TIMEOUT_SECONDS = float(os.getenv("JANSAHAYAK_GEMMA_TIMEOUT_SECONDS", "25"))


def get_llm_runtime_status() -> dict[str, Any]:
    endpoint = GEMMA_ENDPOINT
    endpoint_lower = endpoint.lower()

    if not endpoint:
        provider = "groq" if GROQ_API_KEY else "disabled"
    elif "11434" in endpoint_lower or endpoint_lower.endswith("/api/generate"):
        provider = "ollama"
    elif "/v1/chat/completions" in endpoint_lower or "/chat/completions" in endpoint_lower:
        provider = "openai-compatible"
    else:
        provider = "generic-http"

    if provider == "disabled" and GROQ_API_KEY:
        provider = "groq"

    return {
        "llm_enabled": bool(endpoint) or bool(GROQ_API_KEY),
        "llm_provider": provider,
        "llm_model": GEMMA_MODEL if endpoint else (GROQ_MODEL if GROQ_API_KEY else None),
        "llm_endpoint_configured": bool(endpoint) or bool(GROQ_API_KEY),
        "llm_timeout_seconds": GEMMA_TIMEOUT_SECONDS if endpoint else GROQ_TIMEOUT_SECONDS,
    }


def _normalize_language(language: str | None) -> str:
    if not language:
        return "en"
    return LANGUAGE_ALIASES.get(language.strip().lower(), "en")


def _normalize_text(value: str) -> str:
    return re.sub(r"\s+", " ", value.strip().lower())


def _contains_any(source: str, items: list[str] | tuple[str, ...]) -> bool:
    source_value = _normalize_text(source)
    return any(_normalize_text(item) in source_value for item in items)


@lru_cache(maxsize=1)
def get_scheme_catalog() -> list[dict[str, Any]]:
    if not SCHEME_PATH.exists():
        return []
    with SCHEME_PATH.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def _score_scheme(profile: dict[str, Any], scheme: dict[str, Any]) -> tuple[int, list[str], list[str]]:
    score = 15
    reasons: list[str] = []
    warnings: list[str] = []

    age = int(profile.get("age") or 0)
    income = int(profile.get("income") or 0)
    occupation = str(profile.get("occupation") or "").strip().lower()
    state = str(profile.get("state") or "").strip().lower()
    category = str(profile.get("category") or "").strip().lower()

    age_min = scheme.get("age_min")
    age_max = scheme.get("age_max")
    if age_min is not None and age >= age_min:
        score += 8
        reasons.append(f"Age fits the minimum requirement of {age_min}+")
    if age_max is not None and age <= age_max:
        score += 8
        reasons.append(f"Age fits the upper limit of {age_max}")
    if age_min is not None and age_max is not None and age_min <= age <= age_max:
        score += 8
        reasons.append("Age is directly within the scheme range")

    income_max = scheme.get("income_max")
    if income_max is not None:
        if income <= income_max:
            score += 22
            reasons.append(f"Family income is within the limit of INR {income_max:,}")
        elif income <= int(income_max * 1.2):
            score += 10
            reasons.append("Income is close to the scheme threshold")
        else:
            warnings.append(f"Income limit is around INR {income_max:,}")

    eligible_states = [item.lower() for item in scheme.get("states", [])]
    if not eligible_states or "national" in eligible_states or state in eligible_states:
        score += 16
        reasons.append("State coverage matches the scheme")
    else:
        warnings.append("This scheme may be limited to select states or programs")

    occupations = [item.lower() for item in scheme.get("eligible_occupations", [])]
    target_groups = [item.lower() for item in scheme.get("target_groups", [])]
    if occupation and (occupation in occupations or _contains_any(occupation, target_groups)):
        score += 18
        reasons.append("Occupation or applicant type fits the target group")
    elif "student" in occupation and _contains_any("student", target_groups):
        score += 14
        reasons.append("Student profile matches the target group")

    categories = [item.lower() for item in scheme.get("categories", [])]
    if category and category in categories:
        score += 12
        reasons.append(f"Category match: {category}")

    if _contains_any(occupation, ["student", "learner", "scholar"]):
        score += 8
        reasons.append("Student-style profile increases the fit")

    score = max(0, min(100, score))
    return score, reasons, warnings


def _translate_phrase(text: str, target_language: str) -> str:
    normalized_language = _normalize_language(target_language)
    if normalized_language == "en":
        return text

    translated = text
    for source, target in COMMON_TRANSLATIONS.get(normalized_language, {}).items():
        translated = re.sub(rf"\b{re.escape(source)}\b", target, translated, flags=re.IGNORECASE)

    if normalized_language == "hi":
        return translated.replace("Summary", "सारांश").replace("Actions", "कदम").replace("Warnings", "चेतावनी")

    return translated


def _localize_heading(language: str, key: str) -> str:
    return HEADING_COPY.get(_normalize_language(language), HEADING_COPY["en"])[key]


def _status_from_score(score: int) -> str:
    if score >= 80:
        return "Highly likely"
    if score >= 60:
        return "Likely eligible"
    if score >= 40:
        return "Possible fit"
    return "Needs manual review"


def _gemma_enabled() -> bool:
    return bool(GEMMA_ENDPOINT)


def _groq_enabled() -> bool:
    return bool(GROQ_API_KEY)


def _active_llm_engine_label() -> str:
    if _groq_enabled():
        return "groq+deterministic"
    if _gemma_enabled():
        return "gemma+deterministic"
    return "deterministic-rule-based"


def _call_gemma(prompt: str, system: str = "You are a precise assistant for Indian public-service workflows.") -> str | None:
    if not _gemma_enabled():
        return None

    headers: dict[str, str] = {"Content-Type": "application/json"}
    if GEMMA_API_KEY:
        headers["Authorization"] = f"Bearer {GEMMA_API_KEY}"

    endpoint = GEMMA_ENDPOINT.rstrip("/")

    try:
        with httpx.Client(timeout=GEMMA_TIMEOUT_SECONDS) as client:
            # Support OpenAI-compatible chat endpoints.
            if endpoint.endswith("/v1/chat/completions") or "/chat/completions" in endpoint:
                payload = {
                    "model": GEMMA_MODEL,
                    "messages": [
                        {"role": "system", "content": system},
                        {"role": "user", "content": prompt},
                    ],
                    "temperature": 0.2,
                }
                response = client.post(endpoint, json=payload, headers=headers)
                response.raise_for_status()
                data = response.json()
                return (
                    data.get("choices", [{}])[0]
                    .get("message", {})
                    .get("content", "")
                    .strip()
                ) or None

            # Support Ollama /api/generate endpoints.
            if endpoint.endswith("/api/generate") or endpoint.endswith("/generate"):
                payload = {
                    "model": GEMMA_MODEL,
                    "prompt": f"{system}\n\n{prompt}",
                    "stream": False,
                }
                response = client.post(endpoint, json=payload, headers=headers)
                response.raise_for_status()
                data = response.json()
                return (data.get("response") or "").strip() or None

            # Last-resort generic JSON payload.
            payload = {
                "model": GEMMA_MODEL,
                "prompt": prompt,
                "system": system,
                "temperature": 0.2,
            }
            response = client.post(endpoint, json=payload, headers=headers)
            response.raise_for_status()
            data = response.json()
            return (data.get("response") or data.get("text") or "").strip() or None
    except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError):
        return None


def _call_groq(prompt: str, system: str = "You are a precise assistant for Indian public-service workflows.") -> str | None:
    if not _groq_enabled():
        return None

    headers: dict[str, str] = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {GROQ_API_KEY}",
    }

    payload = {
        "model": GROQ_MODEL,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": prompt},
        ],
        "temperature": 0.2,
    }

    try:
        with httpx.Client(timeout=GROQ_TIMEOUT_SECONDS) as client:
            response = client.post("https://api.groq.com/openai/v1/chat/completions", json=payload, headers=headers)
            response.raise_for_status()
            data = response.json()
            return (
                data.get("choices", [{}])[0]
                .get("message", {})
                .get("content", "")
                .strip()
            ) or None
    except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError):
        return None


def _call_preferred_llm(prompt: str, system: str = "You are a precise assistant for Indian public-service workflows.") -> str | None:
    return _call_gemma(prompt, system=system) or _call_groq(prompt, system=system)


def get_scheme_page_snapshot_for_url(url: str | None, force_refresh: bool = False) -> dict[str, Any] | None:
    return get_scheme_page_snapshot(url or "", force_refresh=force_refresh)


def analyze_user_profile(profile: dict[str, Any]) -> dict[str, Any]:
    language = _normalize_language(profile.get("language"))
    catalog = get_scheme_catalog()
    ranked: list[dict[str, Any]] = []

    for scheme in catalog:
        score, reasons, warnings = _score_scheme(profile, scheme)
        ranked.append(
            {
                "scheme_id": scheme.get("id"),
                "scheme_name": scheme.get("name"),
                "description": scheme.get("description"),
                "eligibility_score": score,
                "status": _status_from_score(score),
                "why_you_qualify": reasons or ["Profile is directionally aligned with the scheme"],
                "benefits": scheme.get("benefits", []),
                "application_steps": scheme.get("application_steps", []),
                "required_documents": scheme.get("required_documents", []),
                "warnings": warnings or scheme.get("warnings", []),
                "official_link": scheme.get("official_link"),
                "support_channel": scheme.get("support_channel"),
            }
        )

    ranked.sort(key=lambda item: item["eligibility_score"], reverse=True)
    recommendations = ranked[:5]

    official_snapshots: list[dict[str, Any]] = []
    for recommendation in recommendations[:3]:
        scheme = next((item for item in catalog if item.get("id") == recommendation.get("scheme_id")), None)
        snapshot = get_scheme_page_snapshot_for_url(scheme.get("official_link") if scheme else None) if scheme else None
        if snapshot:
            recommendation["official_snapshot"] = snapshot
            official_snapshots.append(snapshot)

    if language == "hi":
        summary_text = (
            f"आपकी प्रोफ़ाइल के अनुसार {len(recommendations)} उपयुक्त योजनाएँ मिली हैं। "
            f"नीचे सबसे अच्छे विकल्प उच्चतम स्कोर के साथ दिखाए गए हैं।"
        )
    elif language == "hinglish":
        summary_text = (
            f"Aapki profile ke hisaab se {len(recommendations)} relevant schemes mili hain. "
            f"Neeche best matches highest score ke saath dikh rahe hain."
        )
    else:
        summary_text = f"We found {len(recommendations)} relevant schemes for this profile, ranked by fit and eligibility."

    llm_summary = None
    if recommendations:
        top = recommendations[0]
        llm_prompt = (
            "Given this profile and top government scheme match, provide a concise user-facing explanation "
            "in under 120 words and include two practical next steps.\n\n"
            f"Language: {language}\n"
            f"Profile: {json.dumps(profile, ensure_ascii=False)}\n"
            f"Top recommendation: {json.dumps(top, ensure_ascii=False)}\n"
            f"Official source context: {build_scheme_page_context(top.get('official_snapshot'))}"
        )
        llm_summary = _call_preferred_llm(llm_prompt)

    return {
        "engine": _active_llm_engine_label() if llm_summary else "deterministic-rule-based",
        "language": language,
        "summary": llm_summary or summary_text,
        "deterministic_summary": summary_text,
        "prompt_templates": {"eligibility": ELIGIBILITY_PROMPT_TEMPLATE},
        "source_snapshot_template": SCHEME_SCRAPE_PROMPT_TEMPLATE,
        "recommendations": recommendations,
        "comparison": recommendations[:2],
        "official_snapshots": official_snapshots,
        "llm_enabled": _gemma_enabled() or _groq_enabled(),
        "llm_model": GEMMA_MODEL if _gemma_enabled() else (GROQ_MODEL if _groq_enabled() else None),
        "generated_at": None,
    }


def _split_sentences(text: str) -> list[str]:
    pieces = re.split(r"(?<=[.!?])\s+", re.sub(r"\s+", " ", text.strip()))
    return [piece.strip() for piece in pieces if piece.strip()]


def _extract_keywords(text: str, keywords: tuple[str, ...]) -> list[str]:
    sentences = _split_sentences(text)
    return [sentence for sentence in sentences if any(keyword in sentence.lower() for keyword in keywords)]


def simplify_document(text: str, language: str = "en") -> dict[str, Any]:
    normalized_language = _normalize_language(language)
    clean_text = re.sub(r"\s+", " ", text.strip())
    sentences = _split_sentences(clean_text)

    summary_sentences = sentences[:2] if sentences else [clean_text]
    key_actions = _extract_keywords(clean_text, ("must", "shall", "apply", "submit", "deadline", "required", "within"))[:5]
    warnings = _extract_keywords(clean_text, ("penalty", "late", "invalid", "not eligible", "deadline", "loss", "fine"))[:4]

    bullet_points = sentences[:5] if sentences else [clean_text]
    if normalized_language != "en":
        bullet_points = [_translate_phrase(sentence, normalized_language) for sentence in bullet_points]
        key_actions = [_translate_phrase(sentence, normalized_language) for sentence in key_actions]
        warnings = [_translate_phrase(sentence, normalized_language) for sentence in warnings]
        summary_sentences = [_translate_phrase(sentence, normalized_language) for sentence in summary_sentences]

    llm_text = _call_preferred_llm(
        (
            "Simplify the following government/welfare text for a common citizen. "
            "Return exactly:\n"
            "1) one short paragraph summary\n"
            "2) 4 bullet points\n"
            "3) 3 action items\n"
            "4) 2 warnings if any.\n"
            f"Language: {normalized_language}.\n\n"
            f"Text:\n{clean_text[:4500]}"
        )
    )

    summary_value = " ".join(summary_sentences)
    if llm_text:
        summary_value = llm_text

    return {
        "engine": _active_llm_engine_label() if llm_text else "deterministic-rule-based",
        "language": normalized_language,
        "title": _localize_heading(normalized_language, "summary"),
        "summary": summary_value,
        "eli15_summary": _translate_phrase(
            "This document says what you can get, what you must do, and what happens if you miss the rules.",
            normalized_language,
        ),
        "bullet_summary": bullet_points,
        "key_actions": key_actions or [_translate_phrase("Read the conditions carefully.", normalized_language)],
        "warnings": warnings or [_translate_phrase("Check deadlines and required documents.", normalized_language)],
        "prompt_templates": {"simplification": SIMPLIFICATION_PROMPT_TEMPLATE},
        "llm_enabled": _gemma_enabled() or _groq_enabled(),
        "llm_model": GEMMA_MODEL if _gemma_enabled() else (GROQ_MODEL if _groq_enabled() else None),
    }


def translate_text(text: str, target_language: str) -> dict[str, Any]:
    normalized_language = _normalize_language(target_language)
    llm_output = _call_preferred_llm(
        (
            "Translate this text faithfully. Preserve meaning and keep a natural tone. "
            f"Target language: {normalized_language}.\n\n"
            f"Text:\n{text}"
        )
    )
    translated = llm_output or _translate_phrase(text, normalized_language)
    return {
        "engine": _active_llm_engine_label() if llm_output else "deterministic-rule-based",
        "target_language": normalized_language,
        "translated_text": translated,
        "prompt_templates": {"translation": TRANSLATION_PROMPT_TEMPLATE},
        "llm_enabled": _gemma_enabled() or _groq_enabled(),
        "llm_model": GEMMA_MODEL if _gemma_enabled() else (GROQ_MODEL if _groq_enabled() else None),
    }
