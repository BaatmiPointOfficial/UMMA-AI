# UMMA-AI — Realtime Speech-to-Speech Voice Agent Platform (Phase 1 MVP)

A clean, standalone, decoupled monorepo for building and testing **sub-500ms native Speech-to-Speech AI Voice Agents** powered by **LiveKit WebRTC** and **OpenAI Realtime API** — with architecture ready to swap in **Gemini Multimodal Live API** via a single environment variable.

> **No separate STT/TTS pipelines:** Audio input and output stay unified inside a single native realtime model with Semantic/Server VAD interruption handling (barge-in) enabled by default.

---

## Project Structure

```text
UMMA-AI/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── config.py        # Typed environment configuration loader
│   │   ├── models.py        # Pydantic schemas for API requests & room metadata
│   │   ├── prompts.py       # Ready-to-use Hindi/English Solar & Real Estate templates
│   │   ├── providers.py     # Swappable S2S factory (OpenAI Realtime active, Gemini Live ready)
│   │   ├── main.py          # FastAPI server (CORS, /health, /api/templates, POST /api/get-token)
│   │   └── agent.py         # LiveKit Agents worker (reads metadata & runs native S2S)
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── AssistantsPage.tsx
│   │   │   ├── CreateAssistantModal.tsx
│   │   │   ├── LiveCallModal.tsx
│   │   │   ├── CallLogsPage.tsx
│   │   │   └── ApiSettingsPage.tsx
│   │   ├── data/
│   │   │   ├── templates.ts
│   │   │   └── callLogs.ts
│   │   ├── services/
│   │   │   ├── api.ts
│   │   │   └── storage.ts
│   │   ├── types/
│   │   │   └── index.ts
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── vite.config.ts
├── .gitignore
└── README.md
```

---

## Features (Phase 1 MVP)

### Backend (`/backend`)
- **`POST /api/get-token`**: Issues a LiveKit room JWT and embeds the selected assistant's `name`, `system_prompt`, `voice`, `provider`, and `model` inside LiveKit **room metadata**, **agent dispatch metadata**, and **participant metadata**.
- **`app/agent.py`**: Connects to the LiveKit room, resolves assistant metadata automatically, initializes a single native **OpenAI Realtime API** Speech-to-Speech model with natural interruption handling (`semantic_vad` / `server_vad`), greets the caller immediately, and streams live transcript events to the browser over LiveKit data packets (`umma.transcript`).
- **`app/prompts.py`**: Two production-ready Hindi/English (Hinglish) voice templates:
  1. **Solar Lead Qualifier** (monthly electricity bill, own roof check, free site survey booking).
  2. **Real Estate Lead Qualifier** (2BHK/3BHK configuration, budget range, guided site visit scheduling).
- **Swappable Provider Factory (`app/providers.py`)**: Swap OpenAI Realtime API to Gemini Multimodal Live API by changing `REALTIME_PROVIDER=gemini` with zero frontend changes.

### Frontend (`/frontend`)
- Sleek dark-mode studio UI inspired by **Vapi.ai** with left navigation (`Assistants`, `Call Logs`, `API Settings`).
- **Assistants Page**: Create, search, edit, save (`localStorage`), and delete assistants. Quick-load buttons for **Solar** and **Real Estate** Hindi/English templates, voice selector (`alloy`, `echo`, `shimmer`, `coral`, `ash`, `sage`, `verse`), and prominent **Test Live Call** button.
- **Live Call Modal**: Built on `@livekit/components-react` and `livekit-client` with a pulsing reactive audio visualizer, real-time call timer, live transcript feed, mute toggle, and **End Call** button. Completed test calls are automatically appended to Call Logs in `localStorage`.
- **Call Logs Page**: Searchable, filterable call history table with mock Hindi/English Solar & Real Estate calls, summary stats, and a click-to-open transcript slide-over drawer.
- **API Settings Page**: Configure backend URL, run live `/health` diagnostics, and copy the `.env` template.

---

## Prerequisites

- **Python** 3.10+ (3.12 recommended)
- **Node.js** 18+ (22 recommended) and `npm`
- **LiveKit Cloud** project (or self-hosted LiveKit Server): `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`
- **OpenAI API Key** with Realtime API access: `OPENAI_API_KEY`

---

## Local Setup & Run Commands

Open **three separate terminals** from the repository root (`UMMA-AI/`).

### 1. Configure Environment Variables

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Fill in `backend/.env` with your real credentials:

```env
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your_livekit_api_key
LIVEKIT_API_SECRET=your_livekit_api_secret
OPENAI_API_KEY=sk-your-openai-api-key
```

---

### 2. Terminal 1 — Run the FastAPI Server

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

- Health check: http://localhost:8000/health
- Interactive Swagger docs: http://localhost:8000/docs

---

### 3. Terminal 2 — Run the LiveKit Voice Agent Worker

```bash
cd backend
source .venv/bin/activate        # On Windows: .venv\Scripts\activate
python -m app.agent dev
```

The worker registers under `LIVEKIT_AGENT_NAME` (default: `umma-ai-voice-agent`) and automatically joins every room created by `POST /api/get-token`.

---

### 4. Terminal 3 — Run the React + Vite Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 in your browser, select or create an assistant, and click **Test Live Call**.

---

## Switching to Gemini Multimodal Live API (Later)

1. Install the Google LiveKit plugin in your backend virtualenv:
   ```bash
   cd backend
   source .venv/bin/activate
   pip install livekit-plugins-google
   ```
2. Update `backend/.env`:
   ```env
   REALTIME_PROVIDER=gemini
   GOOGLE_API_KEY=your_google_ai_studio_api_key
   GEMINI_REALTIME_MODEL=gemini-2.5-flash-native-audio-preview-12-2025
   ```
3. Restart both the FastAPI server and the LiveKit agent worker. No frontend changes are required.

---

## API Endpoints Summary

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Readiness check (active provider, model, missing env keys) |
| `GET` | `/api/templates` | Returns built-in Hindi/English Solar & Real Estate prompt templates |
| `GET` | `/api/voices` | Returns supported native speech-to-speech voices |
| `POST` | `/api/get-token` | Generates a LiveKit JWT with room metadata and explicit agent dispatch |
