import { MOCK_CALL_LOGS } from '../data/callLogs';
import { DEFAULT_ASSISTANTS } from '../data/templates';
import type { ApiSettings, Assistant, CallLog } from '../types';

const ASSISTANTS_KEY = 'umma_ai_assistants_v1';
const SETTINGS_KEY = 'umma_ai_settings_v1';
const CALL_LOGS_KEY = 'umma_ai_call_logs_v1';

export const DEFAULT_API_SETTINGS: ApiSettings = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || 'http://localhost:8000',
  defaultProvider: 'openai',
  defaultModel: 'gpt-realtime',
  callerName: 'Web Caller',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function loadAssistants(): Assistant[] {
  const stored = safeRead<Assistant[] | null>(ASSISTANTS_KEY, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  safeWrite(ASSISTANTS_KEY, DEFAULT_ASSISTANTS);
  return DEFAULT_ASSISTANTS;
}

export function saveAssistants(assistants: Assistant[]): void {
  safeWrite(ASSISTANTS_KEY, assistants);
}

export function loadApiSettings(): ApiSettings {
  const stored = safeRead<Partial<ApiSettings> | null>(SETTINGS_KEY, null);
  return {
    ...DEFAULT_API_SETTINGS,
    ...(stored || {}),
  };
}

export function saveApiSettings(settings: ApiSettings): void {
  safeWrite(SETTINGS_KEY, settings);
}

export function loadCallLogs(): CallLog[] {
  const stored = safeRead<CallLog[] | null>(CALL_LOGS_KEY, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  safeWrite(CALL_LOGS_KEY, MOCK_CALL_LOGS);
  return MOCK_CALL_LOGS;
}

export function appendCallLog(log: CallLog): CallLog[] {
  const current = loadCallLogs();
  const next = [log, ...current];
  safeWrite(CALL_LOGS_KEY, next);
  return next;
}

export function resetCallLogs(): CallLog[] {
  safeWrite(CALL_LOGS_KEY, MOCK_CALL_LOGS);
  return MOCK_CALL_LOGS;
}
