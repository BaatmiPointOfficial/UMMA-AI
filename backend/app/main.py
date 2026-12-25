"""UMMA-AI FastAPI Server.

Provides token generation with LiveKit room metadata & explicit agent dispatch,
plus health, voice catalog, and prompt template endpoints.
"""

from __future__ import annotations

import logging
import re
import uuid
from datetime import timedelta

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from livekit import api

from app.config import get_settings
from app.models import (
    SUPPORTED_VOICES,
    HealthResponse,
    RoomMetadata,
    TokenRequest,
    TokenResponse,
)
from app.prompts import list_templates
from app.providers import (
    DEFAULT_OPENAI_VOICE,
    VOICE_CATALOG,
    get_active_model_name,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-7s | %(name)s | %(message)s",
)
logger = logging.getLogger("umma-ai.api")

settings = get_settings()

app = FastAPI(
    title="UMMA-AI Voice Agent API",
    description="Low-latency Speech-to-Speech AI Voice Agent backend powered by LiveKit & OpenAI Realtime API.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _slugify_room_segment(value: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9-]+", "-", value.strip().lower()).strip("-")
    return cleaned[:32] or "assistant"


def _build_room_config(agent_name: str, metadata_json: str) -> api.RoomConfiguration:
    """Create RoomConfiguration embedding agent dispatch and metadata.

    Sets `metadata` on both the room configuration (when supported by the installed
    livekit-protocol version) and the dispatched agent payload so the worker always
    receives the selected assistant configuration on join.
    """
    dispatch = api.RoomAgentDispatch(
        agent_name=agent_name,
        metadata=metadata_json,
    )
    config_kwargs: dict[str, object] = {"agents": [dispatch]}
    if "metadata" in api.RoomConfiguration.DESCRIPTOR.fields_by_name:
        config_kwargs["metadata"] = metadata_json
    return api.RoomConfiguration(**config_kwargs)


@app.get("/health", response_model=HealthResponse, tags=["System"])
async def health_check() -> HealthResponse:
    """Report server readiness and whether LiveKit / provider credentials are configured."""
    missing = list(settings.missing_livekit_vars)
    if settings.realtime_provider == "gemini":
        if not settings.google_api_key:
            missing.append("GOOGLE_API_KEY")
    elif not settings.openai_api_key:
        missing.append("OPENAI_API_KEY")

    provider = "gemini" if settings.realtime_provider == "gemini" else "openai"
    return HealthResponse(
        status="ok",
        realtime_provider=provider,
        model=get_active_model_name(settings, provider),
        livekit_configured=settings.livekit_configured,
        provider_configured=settings.provider_configured,
        agent_name=settings.livekit_agent_name,
        missing_env=missing,
    )


@app.get("/api/templates", tags=["Assistants"])
async def get_prompt_templates() -> dict[str, object]:
    """Return built-in Hindi/English lead qualifier prompt templates."""
    return {"templates": list_templates()}


@app.get("/api/voices", tags=["Assistants"])
async def get_voices() -> dict[str, object]:
    """Return supported native speech-to-speech voices."""
    return {"voices": VOICE_CATALOG}


@app.post("/api/get-token", response_model=TokenResponse, tags=["Calling"])
async def get_token(payload: TokenRequest) -> TokenResponse:
    """Generate a LiveKit access token with assistant metadata embedded in room config.

    Embeds `system_prompt`, `voice`, `name`, `provider`, and `model` inside the
    LiveKit room configuration, agent dispatch metadata, and participant metadata
    so the voice worker configures the native speech-to-speech session immediately.
    """
    if not settings.livekit_configured:
        missing = ", ".join(settings.missing_livekit_vars)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"LiveKit is not configured. Missing environment variables: {missing}",
        )

    provider = payload.provider or (
        "gemini" if settings.realtime_provider == "gemini" else "openai"
    )
    selected_model = payload.model or get_active_model_name(settings, provider)

    if provider == "openai" and payload.voice not in SUPPORTED_VOICES:
        logger.warning("Unknown OpenAI voice '%s'; defaulting to '%s'", payload.voice, DEFAULT_OPENAI_VOICE)
        selected_voice = DEFAULT_OPENAI_VOICE
    else:
        selected_voice = payload.voice

    room_name = (
        payload.room_name.strip()
        if payload.room_name and payload.room_name.strip()
        else f"umma-{_slugify_room_segment(payload.name)}-{uuid.uuid4().hex[:8]}"
    )
    participant_identity = f"caller-{uuid.uuid4().hex[:10]}"

    room_metadata = RoomMetadata(
        assistant_id=payload.assistant_id,
        name=payload.name.strip(),
        system_prompt=payload.system_prompt.strip(),
        voice=selected_voice,
        provider=provider,
        model=selected_model,
        greeting=payload.greeting.strip() if payload.greeting else None,
    )
    metadata_json = room_metadata.model_dump_json(exclude_none=True)

    # Best-effort room pre-creation ensures room.metadata is populated even on
    # LiveKit Server builds where RoomConfiguration omits a top-level metadata field.
    try:
        async with api.LiveKitAPI(
            url=settings.livekit_url,
            api_key=settings.livekit_api_key,
            api_secret=settings.livekit_api_secret,
        ) as lkapi:
            await lkapi.room.create_room(
                api.CreateRoomRequest(
                    name=room_name,
                    metadata=metadata_json,
                    empty_timeout=300,
                )
            )
    except Exception as exc:
        logger.warning(
            "Room pre-creation skipped for '%s' (%s); relying on embedded token room_config.",
            room_name,
            exc,
        )

    room_config = _build_room_config(
        agent_name=settings.livekit_agent_name,
        metadata_json=metadata_json,
    )

    token = (
        api.AccessToken(
            api_key=settings.livekit_api_key,
            api_secret=settings.livekit_api_secret,
        )
        .with_identity(participant_identity)
        .with_name(payload.participant_name or "Web Caller")
        .with_metadata(metadata_json)
        .with_ttl(timedelta(hours=1))
        .with_grants(
            api.VideoGrants(
                room_join=True,
                room=room_name,
                can_publish=True,
                can_subscribe=True,
                can_publish_data=True,
            )
        )
        .with_room_config(room_config)
        .to_jwt()
    )

    logger.info(
        "Issued token room=%s assistant='%s' provider=%s model=%s voice=%s",
        room_name,
        room_metadata.name,
        provider,
        selected_model,
        selected_voice,
    )

    return TokenResponse(
        token=token,
        livekit_url=settings.livekit_url,
        room_name=room_name,
        participant_identity=participant_identity,
        provider=provider,
        model=selected_model,
        voice=selected_voice,
        assistant_name=room_metadata.name,
        room_metadata_embedded=True,
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host=settings.host, port=settings.port, reload=True)
