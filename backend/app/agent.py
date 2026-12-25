"""UMMA-AI LiveKit Voice Agent Worker (Native Speech-to-Speech).

Architecture:
- Connects to a LiveKit room dispatched by POST /api/get-token.
- Reads assistant config (`name`, `system_prompt`, `voice`, `provider`, `model`)
  from job/room/participant metadata.
- Runs a single unified native Speech-to-Speech model (OpenAI Realtime API by default,
  swappable to Gemini Multimodal Live API via `REALTIME_PROVIDER=gemini`) for sub-500ms
  latency with NO separate STT or TTS pipelines.
- Enables natural interruption handling (barge-in) via Realtime VAD.
- Streams real-time transcript events to the browser client over LiveKit data packets.
"""

from __future__ import annotations

import asyncio
import json
import logging
import time
from typing import Any

from dotenv import load_dotenv
from livekit.agents import (
    Agent,
    AgentServer,
    AgentSession,
    AutoSubscribe,
    JobContext,
    cli,
)

from app.config import get_settings
from app.models import RoomMetadata
from app.prompts import PROMPT_TEMPLATES
from app.providers import DEFAULT_OPENAI_VOICE, build_realtime_model

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-7s | %(name)s | %(message)s",
)
logger = logging.getLogger("umma-ai.agent")

settings = get_settings()
server = AgentServer()

TRANSCRIPT_TOPIC = "umma.transcript"


def _default_metadata() -> RoomMetadata:
    """Fallback assistant config used when a room is joined without metadata."""
    default_tpl = PROMPT_TEMPLATES["solar_lead_qualifier"]
    return RoomMetadata(
        assistant_id=default_tpl["id"],
        name=default_tpl["name"],
        system_prompt=default_tpl["system_prompt"],
        voice=default_tpl["default_voice"] or DEFAULT_OPENAI_VOICE,
        provider="gemini" if settings.realtime_provider == "gemini" else "openai",
        model=(
            settings.gemini_realtime_model
            if settings.realtime_provider == "gemini"
            else settings.openai_realtime_model
        ),
        greeting=default_tpl["greeting"],
    )


def _try_parse_metadata(raw: str | None) -> RoomMetadata | None:
    if not raw or not raw.strip():
        return None
    try:
        data = json.loads(raw)
        if not isinstance(data, dict) or not data.get("system_prompt"):
            return None
        return RoomMetadata.model_validate(data)
    except Exception as exc:
        logger.warning("Ignoring invalid metadata payload: %s", exc)
        return None


def _resolve_assistant_metadata(ctx: JobContext, participant_metadata: str | None = None) -> RoomMetadata:
    """Resolve assistant configuration in priority order:
    1. Explicit dispatch job metadata (`ctx.job.metadata`)
    2. LiveKit room metadata (`ctx.room.metadata`)
    3. Joining caller participant metadata
    4. Built-in Solar Lead Qualifier default
    """
    candidates = [
        ("job.metadata", getattr(ctx.job, "metadata", None)),
        ("room.metadata", ctx.room.metadata),
        ("participant.metadata", participant_metadata),
    ]
    for source, raw in candidates:
        parsed = _try_parse_metadata(raw)
        if parsed is not None:
            logger.info("Loaded assistant '%s' from %s", parsed.name, source)
            return parsed

    logger.info("No room metadata found; falling back to default Solar Lead Qualifier.")
    return _default_metadata()


async def _publish_transcript(ctx: JobContext, role: str, text: str) -> None:
    """Send a structured transcript event to the frontend over a reliable data channel."""
    clean = (text or "").strip()
    if not clean:
        return
    payload = json.dumps(
        {
            "type": "transcript",
            "role": role,
            "text": clean,
            "timestamp": int(time.time() * 1000),
        }
    ).encode("utf-8")
    try:
        await ctx.room.local_participant.publish_data(
            payload,
            reliable=True,
            topic=TRANSCRIPT_TOPIC,
        )
    except Exception as exc:
        logger.debug("Failed to publish transcript event: %s", exc)


class UmmaVoiceAgent(Agent):
    """Unified Speech-to-Speech Voice Agent configured dynamically per room."""

    def __init__(self, metadata: RoomMetadata) -> None:
        super().__init__(instructions=metadata.system_prompt)
        self.assistant_metadata = metadata


def _attach_transcript_hooks(ctx: JobContext, session: AgentSession) -> None:
    """Forward finalized user/assistant conversation items to the web dashboard."""

    @session.on("conversation_item_added")
    def _on_conversation_item_added(event: Any) -> None:
        item = getattr(event, "item", None)
        if item is None:
            return
        role = getattr(item, "role", "")
        if role not in ("user", "assistant"):
            return

        text = ""
        text_content = getattr(item, "text_content", None)
        if isinstance(text_content, str):
            text = text_content
        else:
            content = getattr(item, "content", None)
            if isinstance(content, list):
                text = " ".join(
                    part if isinstance(part, str) else getattr(part, "text", "")
                    for part in content
                ).strip()

        if text:
            asyncio.create_task(_publish_transcript(ctx, role, text))


@server.rtc_session(agent_name=settings.livekit_agent_name)
async def entrypoint(ctx: JobContext) -> None:
    """LiveKit worker entrypoint invoked for every incoming voice call room."""
    logger.info("Connecting agent worker to room=%s", ctx.room.name)
    await ctx.connect(auto_subscribe=AutoSubscribe.AUDIO_ONLY)

    participant = await ctx.wait_for_participant()
    logger.info("Caller joined: identity=%s", participant.identity)

    metadata = _resolve_assistant_metadata(ctx, participant_metadata=participant.metadata)
    logger.info(
        "Starting native S2S session | assistant='%s' provider=%s model=%s voice=%s",
        metadata.name,
        metadata.provider,
        metadata.model or settings.openai_realtime_model,
        metadata.voice,
    )

    # Single unified Speech-to-Speech model (OpenAI Realtime API or Gemini Live API)
    # Zero separate STT/TTS pipelines -> sub-500ms conversational latency.
    realtime_model = build_realtime_model(
        settings=settings,
        provider=metadata.provider,
        voice=metadata.voice,
        model=metadata.model,
    )

    session = AgentSession(
        llm=realtime_model,
        allow_interruptions=True,
    )

    _attach_transcript_hooks(ctx, session)

    agent = UmmaVoiceAgent(metadata=metadata)
    await session.start(
        room=ctx.room,
        agent=agent,
    )

    greeting_instruction = metadata.greeting or (
        f"You are {metadata.name}. Greet the caller warmly in 1 short sentence "
        "in natural Hinglish/English following your system instructions, and ask your first question."
    )
    try:
        await session.generate_reply(instructions=greeting_instruction)
    except Exception as exc:
        logger.warning("Initial greeting skipped (%s); waiting for caller to speak.", exc)


if __name__ == "__main__":
    cli.run_app(server)
