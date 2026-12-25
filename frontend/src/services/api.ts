import type { ApiSettings, Assistant, HealthResponse, TokenResponse } from '../types';

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { detail?: string; message?: string };
    if (typeof data.detail === 'string' && data.detail.trim()) return data.detail;
    if (typeof data.message === 'string' && data.message.trim()) return data.message;
  } catch {
    // Fallback to HTTP status text
  }
  return `Request failed (${response.status} ${response.statusText})`;
}

export async function checkBackendHealth(apiBaseUrl: string): Promise<HealthResponse> {
  const base = normalizeBaseUrl(apiBaseUrl);
  const response = await fetch(`${base}/health`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  return (await response.json()) as HealthResponse;
}

export async function requestLiveKitToken(
  assistant: Assistant,
  settings: ApiSettings
): Promise<TokenResponse> {
  const base = normalizeBaseUrl(settings.apiBaseUrl);
  const response = await fetch(`${base}/api/get-token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      assistant_id: assistant.id,
      name: assistant.name,
      system_prompt: assistant.systemPrompt,
      voice: assistant.voice,
      provider: assistant.provider || settings.defaultProvider,
      model: assistant.model || settings.defaultModel,
      greeting: assistant.greeting,
      participant_name: settings.callerName || 'Web Caller',
    }),
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  return (await response.json()) as TokenResponse;
}
