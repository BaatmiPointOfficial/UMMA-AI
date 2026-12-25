"""Pydantic schemas for UMMA-AI API endpoints and LiveKit room metadata."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

SUPPORTED_VOICES: tuple[str, ...] = (
    "alloy",
    "echo",
    "shimmer",
    "coral",
    "ash",
    "ballad",
    "sage",
    "verse",
    "marin",
    "cedar",
)

RealtimeProvider = Literal["openai", "gemini"]


class TokenRequest(BaseModel):
    """Payload accepted by POST /api/get-token."""

    assistant_id: str | None = Field(default=None, max_length=120)
    name: str = Field(
        default="Solar Lead Qualifier",
        min_length=1,
        max_length=120,
        description="Display name of the selected assistant.",
    )
    system_prompt: str = Field(
        ...,
        min_length=10,
        max_length=16000,
        description="System instructions sent to the native speech-to-speech model.",
    )
    voice: str = Field(
        default="coral",
        description="Voice ID (e.g., alloy, echo, shimmer, coral).",
    )
    provider: RealtimeProvider | None = Field(
        default=None,
        description="Optional override: 'openai' or 'gemini'. Defaults to backend REALTIME_PROVIDER.",
    )
    model: str | None = Field(
        default=None,
        max_length=120,
        description="Optional realtime model ID override.",
    )
    greeting: str | None = Field(
        default=None,
        max_length=1000,
        description="Optional opening instruction spoken when the caller connects.",
    )
    room_name: str | None = Field(
        default=None,
        max_length=120,
        description="Optional custom LiveKit room name. Auto-generated if omitted.",
    )
    participant_name: str | None = Field(
        default="Web Caller",
        max_length=100,
    )


class RoomMetadata(BaseModel):
    """Structured JSON stored in LiveKit room metadata and agent dispatch payload."""

    assistant_id: str | None = None
    name: str
    system_prompt: str
    voice: str
    provider: RealtimeProvider = "openai"
    model: str | None = None
    greeting: str | None = None


class TokenResponse(BaseModel):
    """Response returned by POST /api/get-token."""

    token: str
    livekit_url: str
    room_name: str
    participant_identity: str
    provider: RealtimeProvider
    model: str
    voice: str
    assistant_name: str
    room_metadata_embedded: bool = True


class VoiceOption(BaseModel):
    id: str
    label: str
    tone: str
    provider: RealtimeProvider


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    service: str = "umma-ai-backend"
    realtime_provider: RealtimeProvider
    model: str
    livekit_configured: bool
    provider_configured: bool
    agent_name: str
    missing_env: list[str]
