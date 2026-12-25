"""Typed configuration loader for UMMA-AI backend."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv

# Load backend/.env when present (falls back to process environment in production)
_BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(_BACKEND_DIR / ".env")


def _parse_csv(raw: str) -> list[str]:
    return [item.strip() for item in raw.split(",") if item.strip()]


@dataclass(frozen=True)
class Settings:
    """Runtime settings shared by the FastAPI server and LiveKit agent worker."""

    # LiveKit connection & dispatch
    livekit_url: str = field(default_factory=lambda: os.getenv("LIVEKIT_URL", "").strip())
    livekit_api_key: str = field(default_factory=lambda: os.getenv("LIVEKIT_API_KEY", "").strip())
    livekit_api_secret: str = field(default_factory=lambda: os.getenv("LIVEKIT_API_SECRET", "").strip())
    livekit_agent_name: str = field(
        default_factory=lambda: os.getenv("LIVEKIT_AGENT_NAME", "umma-ai-voice-agent").strip()
    )

    # Realtime speech-to-speech provider config
    realtime_provider: str = field(
        default_factory=lambda: os.getenv("REALTIME_PROVIDER", "openai").strip().lower()
    )
    openai_api_key: str = field(default_factory=lambda: os.getenv("OPENAI_API_KEY", "").strip())
    openai_realtime_model: str = field(
        default_factory=lambda: os.getenv("OPENAI_REALTIME_MODEL", "gpt-realtime").strip()
    )
    google_api_key: str = field(default_factory=lambda: os.getenv("GOOGLE_API_KEY", "").strip())
    gemini_realtime_model: str = field(
        default_factory=lambda: os.getenv(
            "GEMINI_REALTIME_MODEL", "gemini-2.5-flash-native-audio-preview-12-2025"
        ).strip()
    )

    # Turn detection / interruption tuning
    vad_mode: str = field(default_factory=lambda: os.getenv("VAD_MODE", "semantic_vad").strip().lower())
    semantic_vad_eagerness: str = field(
        default_factory=lambda: os.getenv("SEMANTIC_VAD_EAGERNESS", "medium").strip().lower()
    )
    server_vad_threshold: float = field(
        default_factory=lambda: float(os.getenv("SERVER_VAD_THRESHOLD", "0.5"))
    )
    server_vad_silence_ms: int = field(
        default_factory=lambda: int(os.getenv("SERVER_VAD_SILENCE_MS", "450"))
    )

    # FastAPI server
    host: str = field(default_factory=lambda: os.getenv("HOST", "0.0.0.0").strip())
    port: int = field(default_factory=lambda: int(os.getenv("PORT", "8000")))
    cors_origins: list[str] = field(
        default_factory=lambda: _parse_csv(
            os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
        )
    )

    @property
    def livekit_configured(self) -> bool:
        return bool(self.livekit_url and self.livekit_api_key and self.livekit_api_secret)

    @property
    def missing_livekit_vars(self) -> list[str]:
        missing: list[str] = []
        if not self.livekit_url:
            missing.append("LIVEKIT_URL")
        if not self.livekit_api_key:
            missing.append("LIVEKIT_API_KEY")
        if not self.livekit_api_secret:
            missing.append("LIVEKIT_API_SECRET")
        return missing

    @property
    def provider_configured(self) -> bool:
        if self.realtime_provider == "gemini":
            return bool(self.google_api_key)
        return bool(self.openai_api_key)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached runtime settings instance."""
    return Settings()
