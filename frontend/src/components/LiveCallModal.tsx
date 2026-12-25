import { useCallback, useEffect, useRef, useState } from 'react';
import {
  LiveKitRoom,
  RoomAudioRenderer,
  useConnectionState,
  useLocalParticipant,
  useRoomContext,
  useVoiceAssistant,
} from '@livekit/components-react';
import { ConnectionState, RoomEvent } from 'livekit-client';
import {
  AlertTriangle,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  RefreshCw,
  Volume2,
  X,
} from 'lucide-react';
import { requestLiveKitToken } from '../services/api';
import type {
  ApiSettings,
  Assistant,
  CallLog,
  TokenResponse,
  TranscriptEntry,
} from '../types';

interface LiveCallModalProps {
  assistant: Assistant | null;
  settings: ApiSettings;
  onClose: () => void;
  onCallSaved: (log: CallLog) => void;
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface ActiveRoomPanelProps {
  assistant: Assistant;
  sessionInfo: TokenResponse;
  onHangUp: (durationSec: number, transcript: TranscriptEntry[]) => void;
}

function ActiveRoomPanel({ assistant, sessionInfo, onHangUp }: ActiveRoomPanelProps) {
  const room = useRoomContext();
  const connectionState = useConnectionState();
  const { state: agentState, audioTrack } = useVoiceAssistant();
  const { localParticipant, isMicrophoneEnabled } = useLocalParticipant();

  const [elapsedSec, setElapsedSec] = useState(0);
  const [isTogglingMic, setIsTogglingMic] = useState(false);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const finishedRef = useRef(false);

  // Elapsed call timer
  useEffect(() => {
    if (connectionState !== ConnectionState.Connected) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [connectionState]);

  // Receive live structured transcript events published by backend/app/agent.py
  useEffect(() => {
    const decoder = new TextDecoder();
    const handleData = (
      payload: Uint8Array,
      _participant: unknown,
      _kind: unknown,
      topic?: string
    ) => {
      if (topic && topic !== 'umma.transcript') return;
      try {
        const parsed = JSON.parse(decoder.decode(payload)) as {
          type?: string;
          role?: 'user' | 'assistant';
          text?: string;
          timestamp?: number;
        };
        if (parsed.type === 'transcript' && parsed.text && (parsed.role === 'user' || parsed.role === 'assistant')) {
          setTranscript((prev) => [
            ...prev,
            {
              id: `${parsed.role}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              role: parsed.role!,
              text: parsed.text!,
              timestamp: parsed.timestamp || Date.now(),
            },
          ]);
        }
      } catch {
        // Ignore unrelated room data packets
      }
    };

    room.on(RoomEvent.DataReceived, handleData);
    return () => {
      room.off(RoomEvent.DataReceived, handleData);
    };
  }, [room]);

  // Auto-scroll transcript panel
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  const handleToggleMute = async () => {
    if (isTogglingMic) return;
    setIsTogglingMic(true);
    try {
      await localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled);
    } finally {
      setIsTogglingMic(false);
    }
  };

  const handleEndCall = useCallback(async () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    try {
      await room.disconnect();
    } catch {
      // Room may already be disconnected
    }
    onHangUp(elapsedSec, transcript);
  }, [elapsedSec, onHangUp, room, transcript]);

  const isConnected = connectionState === ConnectionState.Connected;
  const isSpeaking = agentState === 'speaking';
  const isListening = agentState === 'listening';
  const isThinking = agentState === 'thinking';

  const statusMeta = (() => {
    if (!isConnected) {
      return {
        label: connectionState === ConnectionState.Reconnecting ? 'Reconnecting…' : 'Connecting room…',
        dotClass: 'bg-amber-400',
        ringColor: 'border-amber-400/35 bg-amber-500/10',
        orbColor: 'from-amber-500/20 to-amber-500/5 border-amber-400/40 text-amber-300',
        barColor: 'bg-amber-400',
      };
    }
    if (isSpeaking) {
      return {
        label: 'AI Speaking',
        dotClass: 'bg-emerald-400',
        ringColor: 'border-emerald-400/40 bg-emerald-500/15',
        orbColor: 'from-emerald-500/30 to-teal-500/10 border-emerald-400/60 text-emerald-300',
        barColor: 'bg-emerald-400',
      };
    }
    if (isThinking) {
      return {
        label: 'Processing',
        dotClass: 'bg-amber-400',
        ringColor: 'border-amber-400/35 bg-amber-500/10',
        orbColor: 'from-amber-500/25 to-emerald-500/5 border-amber-400/45 text-amber-300',
        barColor: 'bg-amber-300',
      };
    }
    if (isListening || audioTrack) {
      return {
        label: isMicrophoneEnabled ? 'Listening' : 'Mic Muted',
        dotClass: isMicrophoneEnabled ? 'bg-sky-400' : 'bg-zinc-500',
        ringColor: isMicrophoneEnabled
          ? 'border-sky-400/35 bg-sky-500/10'
          : 'border-zinc-600/40 bg-zinc-700/10',
        orbColor: isMicrophoneEnabled
          ? 'from-sky-500/25 to-teal-500/10 border-sky-400/50 text-sky-300'
          : 'from-zinc-700/30 to-zinc-800/20 border-zinc-600/50 text-zinc-400',
        barColor: isMicrophoneEnabled ? 'bg-sky-400' : 'bg-zinc-500',
      };
    }
    return {
      label: 'Waiting for agent…',
      dotClass: 'bg-amber-400',
      ringColor: 'border-amber-400/30 bg-amber-500/10',
      orbColor: 'from-emerald-500/15 to-zinc-900/40 border-line-strong text-zinc-300',
      barColor: 'bg-zinc-400',
    };
  })();

  const barHeights = isSpeaking
    ? [42, 85, 100, 74, 92, 58, 88, 64, 46]
    : isListening && isMicrophoneEnabled
      ? [24, 44, 62, 48, 56, 36, 52, 34, 22]
      : isThinking
        ? [30, 38, 48, 38, 30, 38, 48, 38, 30]
        : [16, 18, 22, 18, 16, 18, 22, 18, 16];

  return (
    <div className="flex flex-col">
      <RoomAudioRenderer />

      {/* Center Audio Visualizer */}
      <div className="flex flex-col items-center justify-center px-6 py-8">
        <div className="mb-5 flex items-center gap-2 rounded-full border border-line-strong bg-surface-elevated px-3.5 py-1.5 text-xs font-medium text-zinc-200">
          <span
            className={`h-2 w-2 rounded-full ${statusMeta.dotClass} ${
              isConnected ? 'animate-pulse' : ''
            }`}
          />
          <span>{statusMeta.label}</span>
          <span className="text-zinc-600">·</span>
          <span className="font-mono text-zinc-400">{formatDuration(elapsedSec)}</span>
        </div>

        {/* Pulsing Orb */}
        <div className="relative flex h-44 w-44 items-center justify-center">
          {(isSpeaking || (isListening && isMicrophoneEnabled)) && (
            <>
              <div
                className={`absolute inset-0 rounded-full border ${statusMeta.ringColor} animate-voice-pulse-slow`}
              />
              <div
                className={`absolute inset-4 rounded-full border ${statusMeta.ringColor} animate-voice-pulse`}
              />
            </>
          )}

          <div
            className={`relative z-10 flex h-28 w-28 flex-col items-center justify-center rounded-full border bg-gradient-to-b shadow-2xl transition-all duration-300 ${statusMeta.orbColor}`}
          >
            {/* Dynamic Bar Equalizer */}
            <div className="flex h-10 items-center justify-center gap-1">
              {barHeights.map((height, idx) => (
                <span
                  key={idx}
                  className={`w-1 rounded-full transition-all duration-200 ${statusMeta.barColor} ${
                    isSpeaking || (isListening && isMicrophoneEnabled)
                      ? 'animate-wave-bar'
                      : ''
                  }`}
                  style={{
                    height: `${height}%`,
                    animationDelay: `${idx * 0.08}s`,
                    animationDuration: isSpeaking ? '0.68s' : '1.35s',
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 text-center">
          <p className="text-sm font-medium text-zinc-100">{assistant.name}</p>
          <p className="mt-1 flex items-center justify-center gap-2 text-xs text-zinc-500">
            <span className="inline-flex items-center gap-1 font-mono">
              <Volume2 className="h-3 w-3" />
              {sessionInfo.voice}
            </span>
            <span>·</span>
            <span className="font-mono">{sessionInfo.model}</span>
          </p>
        </div>

        {/* Call Metadata Pill */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono text-zinc-500">
          <span className="rounded-md border border-line bg-surface-elevated px-2 py-0.5">
            room: {sessionInfo.room_name}
          </span>
          <span className="rounded-md border border-line bg-surface-elevated px-2 py-0.5 text-emerald-400/90">
            {sessionInfo.provider === 'gemini' ? 'Gemini Live S2S' : 'OpenAI Realtime S2S'}
          </span>
        </div>
      </div>

      {/* Live Transcript Feed */}
      <div className="mx-6 mb-5 rounded-xl border border-line bg-canvas/80 p-3.5">
        <div className="mb-2 flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-zinc-500">
          <span className="inline-flex items-center gap-1.5">
            <Radio className="h-3 w-3 text-emerald-400" />
            Live Transcript
          </span>
          <span className="font-mono normal-case text-zinc-600">
            {transcript.length} turns
          </span>
        </div>
        <div className="h-32 overflow-y-auto space-y-2 pr-1 text-xs">
          {transcript.length === 0 ? (
            <p className="py-8 text-center text-zinc-500">
              Speak naturally in Hindi or English. You can interrupt the assistant anytime.
            </p>
          ) : (
            transcript.map((entry) => (
              <div
                key={entry.id}
                className={`flex flex-col ${
                  entry.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <span className="mb-0.5 text-[10px] uppercase tracking-wider text-zinc-500">
                  {entry.role === 'user' ? 'You' : assistant.name}
                </span>
                <p
                  className={`max-w-[85%] rounded-lg px-2.5 py-1.5 leading-relaxed ${
                    entry.role === 'user'
                      ? 'bg-emerald-500/15 text-emerald-100 border border-emerald-500/25'
                      : 'bg-surface-elevated text-zinc-200 border border-line'
                  }`}
                >
                  {entry.text}
                </p>
              </div>
            ))
          )}
          <div ref={transcriptEndRef} />
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="flex items-center justify-center gap-4 border-t border-line bg-surface-elevated/60 px-6 py-4 rounded-b-2xl">
        <button
          id="btn-toggle-mute"
          type="button"
          onClick={handleToggleMute}
          disabled={!isConnected || isTogglingMic}
          className={`inline-flex h-12 items-center gap-2 rounded-full border px-5 text-sm font-medium transition-all ${
            !isMicrophoneEnabled
              ? 'border-amber-500/50 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
              : 'border-line-strong bg-surface hover:bg-surface-hover text-zinc-100'
          }`}
          aria-label={isMicrophoneEnabled ? 'Mute microphone' : 'Unmute microphone'}
        >
          {isMicrophoneEnabled ? (
            <>
              <Mic className="h-4 w-4 text-emerald-400" />
              Mute
            </>
          ) : (
            <>
              <MicOff className="h-4 w-4" />
              Unmute
            </>
          )}
        </button>

        <button
          id="btn-end-call"
          type="button"
          onClick={handleEndCall}
          className="inline-flex h-12 items-center gap-2 rounded-full bg-red-500 px-6 text-sm font-medium text-white shadow-lg shadow-red-500/20 transition-all hover:bg-red-400 active:scale-[0.98]"
        >
          <PhoneOff className="h-4 w-4" />
          End Call
        </button>
      </div>
    </div>
  );
}

export function LiveCallModal({
  assistant,
  settings,
  onClose,
  onCallSaved,
}: LiveCallModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionInfo, setSessionInfo] = useState<TokenResponse | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!assistant) return;
    let cancelled = false;

    const connect = async () => {
      setLoading(true);
      setError(null);
      setSessionInfo(null);

      try {
        const res = await requestLiveKitToken(assistant, settings);
        if (!cancelled) {
          setSessionInfo(res);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to reach FastAPI backend to generate LiveKit token.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void connect();
    return () => {
      cancelled = true;
    };
  }, [assistant, settings, attempt]);

  if (!assistant) return null;

  const handleHangUp = (durationSec: number, transcript: TranscriptEntry[]) => {
    if (sessionInfo) {
      const preview =
        transcript.length > 0
          ? transcript[transcript.length - 1].text
          : durationSec > 0
            ? 'Live WebRTC call completed (no transcript events received).'
            : 'Call ended before audio exchange.';

      onCallSaved({
        id: `call-${Date.now().toString(36)}`,
        date: new Date().toISOString(),
        assistantId: assistant.id,
        assistantName: assistant.name,
        durationSec,
        status: durationSec >= 10 ? 'Completed' : 'Missed',
        voice: sessionInfo.voice,
        provider: sessionInfo.provider,
        roomName: sessionInfo.room_name,
        transcriptPreview: preview,
        transcript,
        source: 'live',
      });
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="live-call-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-line-strong bg-surface shadow-2xl animate-fade-in">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            <h2 id="live-call-modal-title" className="text-sm font-semibold text-zinc-100">
              Live Web Call
            </h2>
          </div>
          <button
            id="live-call-close"
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-surface-hover hover:text-zinc-100"
            aria-label="Close live call modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        {loading && (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
            <p className="mt-4 text-sm font-medium text-zinc-100">
              Creating LiveKit session…
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Requesting room token from{' '}
              <span className="font-mono text-zinc-400">{settings.apiBaseUrl}</span>
            </p>
          </div>
        )}

        {!loading && error && (
          <div className="p-6 space-y-5">
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                <div className="space-y-1.5 text-xs">
                  <p className="font-semibold text-amber-200">
                    Could not start live call
                  </p>
                  <p className="text-amber-100/80 leading-relaxed">{error}</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-line bg-surface-elevated p-4 text-xs text-zinc-400 space-y-2">
              <p className="font-medium text-zinc-200">Quick checklist:</p>
              <ol className="list-decimal list-inside space-y-1 leading-relaxed">
                <li>
                  Ensure <code className="font-mono text-zinc-200">backend/.env</code> has{' '}
                  <code className="font-mono text-zinc-200">LIVEKIT_URL</code>,{' '}
                  <code className="font-mono text-zinc-200">LIVEKIT_API_KEY</code>,{' '}
                  <code className="font-mono text-zinc-200">LIVEKIT_API_SECRET</code>, and{' '}
                  <code className="font-mono text-zinc-200">OPENAI_API_KEY</code>.
                </li>
                <li>
                  Run FastAPI server:{' '}
                  <code className="font-mono text-emerald-400">uvicorn app.main:app --reload</code>
                </li>
                <li>
                  Run LiveKit worker:{' '}
                  <code className="font-mono text-emerald-400">python -m app.agent dev</code>
                </li>
              </ol>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button type="button" onClick={onClose} className="btn-secondary">
                Close
              </button>
              <button
                id="btn-retry-call"
                type="button"
                onClick={() => setAttempt((n) => n + 1)}
                className="btn-primary"
              >
                <RefreshCw className="h-4 w-4" />
                Retry Connection
              </button>
            </div>
          </div>
        )}

        {!loading && !error && sessionInfo && (
          <LiveKitRoom
            token={sessionInfo.token}
            serverUrl={sessionInfo.livekit_url}
            connect={true}
            audio={true}
            video={false}
            onError={(roomErr) => {
              setError(roomErr.message || 'LiveKit WebRTC connection failed.');
            }}
          >
            <ActiveRoomPanel
              assistant={assistant}
              sessionInfo={sessionInfo}
              onHangUp={handleHangUp}
            />
          </LiveKitRoom>
        )}
      </div>
    </div>
  );
}
