"""JanSahayak AI application settings."""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
import os
from dotenv import load_dotenv


ROOT_DIR = Path(__file__).resolve().parents[2]
for candidate in (ROOT_DIR / "backend" / ".env", ROOT_DIR / ".env"):
    if candidate.exists():
        load_dotenv(candidate)
        break


def _parse_csv_env(name: str, default: str) -> list[str]:
    raw_value = os.getenv(name, default)
    return [item.strip() for item in raw_value.split(",") if item.strip()]


@dataclass(slots=True)
class Settings:
    app_name: str = "JanSahayak AI"
    app_version: str = "1.0.0"
    environment: str = os.getenv("JANSAHAYAK_ENV", "development")
    api_host: str = os.getenv("JANSAHAYAK_API_HOST", "0.0.0.0")
    api_port: int = int(os.getenv("JANSAHAYAK_API_PORT", "8000"))
    cors_origins: list[str] = field(default_factory=lambda: _parse_csv_env("JANSAHAYAK_CORS_ORIGINS", "*"))
    max_upload_size_mb: int = int(os.getenv("JANSAHAYAK_MAX_UPLOAD_MB", "12"))
    scheme_catalog_path: Path = ROOT_DIR / "data" / "schemes.json"
    gemma_endpoint: str | None = os.getenv("JANSAHAYAK_GEMMA_ENDPOINT")
    gemma_api_key: str | None = os.getenv("JANSAHAYAK_GEMMA_API_KEY")
    groq_api_key: str | None = os.getenv("JANSAHAYAK_GROQ_API_KEY")
    groq_model: str = os.getenv("JANSAHAYAK_GROQ_MODEL", "llama-3.3-70b-versatile")


settings = Settings()


def get_settings() -> Settings:
    return settings