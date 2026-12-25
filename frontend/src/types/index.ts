export type NavSection = 'assistants' | 'call-logs' | 'api-settings';

export type RealtimeProvider = 'openai' | 'gemini';

export type CallStatus = 'Completed' | 'Site Visit Booked' | 'Missed' | 'Qualified' | 'Callback Requested';

export interface VoiceOption {
  id: string;
  label: string;
  tone: string;
  genderHint: string;
  provider: RealtimeProvider;
}

export interface PromptTemplate {
  id: string;
  name: string;
  shortLabel: string;
  category: string;
  language: string;
  defaultVoice: string;
  description: string;
  greeting: string;
  systemPrompt: string;
}

export interface Assistant {
  id: string;
  name: string;
  systemPrompt: string;
  voice: string;
  provider: RealtimeProvider;
  model: string;
  language: string;
  greeting?: string;
  templateId?: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TranscriptEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
}

export interface CallLog {
  id: string;
  date: string;
  assistantId: string;
  assistantName: string;
  durationSec: number;
  status: CallStatus;
  voice: string;
  provider: RealtimeProvider;
  roomName: string;
  transcriptPreview: string;
  transcript: TranscriptEntry[];
  source: 'mock' | 'live';
}

export interface ApiSettings {
  apiBaseUrl: string;
  defaultProvider: RealtimeProvider;
  defaultModel: string;
  callerName: string;
}

export interface TokenResponse {
  token: string;
  livekit_url: string;
  room_name: string;
  participant_identity: string;
  provider: RealtimeProvider;
  model: string;
  voice: string;
  assistant_name: string;
  room_metadata_embedded: boolean;
}

export interface HealthResponse {
  status: 'ok';
  service: string;
  realtime_provider: RealtimeProvider;
  model: string;
  livekit_configured: boolean;
  provider_configured: boolean;
  agent_name: string;
  missing_env: string[];
}
