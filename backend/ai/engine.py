"""Deterministic reasoning helpers for JanSahayak AI."""

from __future__ import annotations

from functools import lru_cache
import json
import re
from pathlib import Path
from typing import Any

from .prompts import ELIGIBILITY_PROMPT_TEMPLATE, SIMPLIFICATION_PROMPT_TEMPLATE, TRANSLATION_PROMPT_TEMPLATE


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

    return {
        "engine": "deterministic-rule-based",
        "language": language,
        "summary": summary_text,
        "prompt_templates": {"eligibility": ELIGIBILITY_PROMPT_TEMPLATE},
        "recommendations": recommendations,
        "comparison": recommendations[:2],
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

    return {
        "engine": "deterministic-rule-based",
        "language": normalized_language,
        "title": _localize_heading(normalized_language, "summary"),
        "summary": " ".join(summary_sentences),
        "eli15_summary": _translate_phrase(
            "This document says what you can get, what you must do, and what happens if you miss the rules.",
            normalized_language,
        ),
        "bullet_summary": bullet_points,
        "key_actions": key_actions or [_translate_phrase("Read the conditions carefully.", normalized_language)],
        "warnings": warnings or [_translate_phrase("Check deadlines and required documents.", normalized_language)],
        "prompt_templates": {"simplification": SIMPLIFICATION_PROMPT_TEMPLATE},
    }


def translate_text(text: str, target_language: str) -> dict[str, Any]:
    normalized_language = _normalize_language(target_language)
    translated = _translate_phrase(text, normalized_language)
    return {
        "engine": "deterministic-rule-based",
        "target_language": normalized_language,
        "translated_text": translated,
        "prompt_templates": {"translation": TRANSLATION_PROMPT_TEMPLATE},
    }
