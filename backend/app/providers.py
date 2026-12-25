"""Swappable Speech-to-Speech Realtime Model Factory.

Keeps UMMA-AI strictly on a single unified native audio model (zero separate STT/TTS
pipelines) for sub-500ms latency, while cleanly isolating provider-specific setup so
swapping between OpenAI Realtime API and Gemini Multimodal Live API is a single config
change (`REALTIME_PROVIDER=openai|gemini`).
"""

from __future__ import annotations

import logging
from typing import Any

from app.config import Settings
from app.models import SUPPORTED_VOICES

logger = logging.getLogger("umma-ai.providers")

DEFAULT_OPENAI_VOICE = "coral"
DEFAULT_GEMINI_VOICE = "Puck"

VOICE_CATALOG: list[dict[str, str]] = [
    {"id": "alloy", "label": "Alloy", "tone": "Balanced & Neutral", "provider": "openai"},
    {"id": "echo", "label": "Echo", "tone": "Warm Male Advisor", "provider": "openai"},
    {"id": "shimmer", "label": "Shimmer", "tone": "Clear & Energetic", "provider": "openai"},
    {"id": "coral", "label": "Coral", "tone": "Friendly & Natural", "provider": "openai"},
    {"id": "ash", "label": "Ash", "tone": "Calm & Confident", "provider": "openai"},
    {"id": "sage", "label": "Sage", "tone": "Crisp & Consultative", "provider": "openai"},
    {"id": "verse", "label": "Verse", "tone": "Expressive & Dynamic", "provider": "openai"},
]


def _build_openai_turn_detection(settings: Settings) -> Any:
    """Build OpenAI Realtime turn-detection config with natural interruption enabled."""
    try:
        from openai.types.realtime.realtime_audio_input_turn_detection import (
            SemanticVad,
            ServerVad,
        )
    except ImportError:
        from openai.types.beta.realtime.session import TurnDetection

        if settings.vad_mode == "server_vad":
            return TurnDetection(
                type="server_vad",
                threshold=settings.server_vad_threshold,
                prefix_padding_ms=300,
                silence_duration_ms=settings.server_vad_silence_ms,
                create_response=True,
                interrupt_response=True,
            )
        return TurnDetection(
            type="semantic_vad",
            eagerness=settings.semantic_vad_eagerness,
            create_response=True,
            interrupt_response=True,
        )

    if settings.vad_mode == "server_vad":
        return ServerVad(
            type="server_vad",
            threshold=settings.server_vad_threshold,
            prefix_padding_ms=300,
            silence_duration_ms=settings.server_vad_silence_ms,
            create_response=True,
            interrupt_response=True,
        )

    return SemanticVad(
        type="semantic_vad",
        eagerness=settings.semantic_vad_eagerness,
        create_response=True,
        interrupt_response=True,
    )


def _create_openai_realtime_model(
    *,
    settings: Settings,
    voice: str,
    model: str | None = None,
) -> Any:
    """Instantiate the native OpenAI Realtime speech-to-speech model."""
    from livekit.plugins import openai

    if not settings.openai_api_key:
        raise RuntimeError(
            "OPENAI_API_KEY is missing. Set it in backend/.env to run OpenAI Realtime API."
        )

    selected_voice = voice if voice in SUPPORTED_VOICES else DEFAULT_OPENAI_VOICE
    selected_model = model or settings.openai_realtime_model
    turn_detection = _build_openai_turn_detection(settings)

    logger.info(
        "Initializing OpenAI Realtime S2S model=%s voice=%s vad=%s",
        selected_model,
        selected_voice,
        settings.vad_mode,
    )

    return openai.realtime.RealtimeModel(
        model=selected_model,
        voice=selected_voice,
        api_key=settings.openai_api_key,
        turn_detection=turn_detection,
        modalities=["audio", "text"],
    )


def _create_gemini_realtime_model(
    *,
    settings: Settings,
    voice: str,
    model: str | None = None,
) -> Any:
    """Instantiate the native Gemini Multimodal Live API speech-to-speech model.

    Requires installing `livekit-plugins-google` and setting `GOOGLE_API_KEY`.
    """
    try:
        from livekit.plugins import google
    except ImportError as exc:
        raise RuntimeError(
            "Gemini Multimodal Live provider selected, but `livekit-plugins-google` is not installed. "
            "Run: pip install livekit-plugins-google"
        ) from exc

    if not settings.google_api_key:
        raise RuntimeError(
            "GOOGLE_API_KEY is missing. Set it in backend/.env to run Gemini Multimodal Live API."
        )

    selected_model = model or settings.gemini_realtime_model
    # OpenAI voice names are mapped safely to a natural Gemini voice when not already a Gemini voice
    selected_voice = DEFAULT_GEMINI_VOICE if voice in SUPPORTED_VOICES else voice

    logger.info(
        "Initializing Gemini Live S2S model=%s voice=%s",
        selected_model,
        selected_voice,
    )

    return google.realtime.RealtimeModel(
        model=selected_model,
        voice=selected_voice,
        api_key=settings.google_api_key,
    )


def build_realtime_model(
    *,
    settings: Settings,
    provider: str | None = None,
    voice: str = DEFAULT_OPENAI_VOICE,
    model: str | None = None,
) -> Any:
    """Factory returning a unified native speech-to-speech RealtimeModel.

    Supports:
    - `openai` (default): OpenAI Realtime API (`livekit-plugins-openai`)
    - `gemini`: Gemini Multimodal Live API (`livekit-plugins-google`)
    """
    selected_provider = (provider or settings.realtime_provider or "openai").strip().lower()

    if selected_provider == "openai":
        return _create_openai_realtime_model(settings=settings, voice=voice, model=model)
    if selected_provider == "gemini":
        return _create_gemini_realtime_model(settings=settings, voice=voice, model=model)

    raise ValueError(
        f"Unsupported realtime provider '{selected_provider}'. Expected 'openai' or 'gemini'."
    )


def get_active_model_name(settings: Settings, provider: str | None = None) -> str:
    """Return the configured model ID for a given provider."""
    selected = (provider or settings.realtime_provider or "openai").strip().lower()
    if selected == "gemini":
        return settings.gemini_realtime_model
    return settings.openai_realtime_model
