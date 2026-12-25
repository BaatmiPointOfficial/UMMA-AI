import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  RefreshCw,
  Server,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { checkBackendHealth } from '../services/api';
import type { ApiSettings, HealthResponse } from '../types';

interface ApiSettingsPageProps {
  settings: ApiSettings;
  onSaveSettings: (next: ApiSettings) => void;
  onHealthUpdate: (health: HealthResponse | null) => void;
}

const ENV_SNIPPET = `LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your_livekit_api_key
LIVEKIT_API_SECRET=your_livekit_api_secret
OPENAI_API_KEY=sk-your-openai-api-key

# Active Speech-to-Speech Provider ("openai" or "gemini")
REALTIME_PROVIDER=openai
OPENAI_REALTIME_MODEL=gpt-realtime`;

export function ApiSettingsPage({
  settings,
  onSaveSettings,
  onHealthUpdate,
}: ApiSettingsPageProps) {
  const [apiBaseUrl, setApiBaseUrl] = useState(settings.apiBaseUrl);
  const [callerName, setCallerName] = useState(settings.callerName);
  const [checking, setChecking] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...settings,
      apiBaseUrl: apiBaseUrl.trim() || 'http://localhost:8000',
      callerName: callerName.trim() || 'Web Caller',
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  const handleCheckHealth = async () => {
    setChecking(true);
    setHealthError(null);
    try {
      const res = await checkBackendHealth(apiBaseUrl);
      setHealth(res);
      onHealthUpdate(res);
    } catch (err) {
      setHealth(null);
      onHealthUpdate(null);
      setHealthError(
        err instanceof Error
          ? err.message
          : 'Could not reach backend server. Ensure uvicorn is running.'
      );
    } finally {
      setChecking(false);
    }
  };

  const handleCopyEnv = async () => {
    try {
      await navigator.clipboard.writeText(ENV_SNIPPET);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-canvas">
      <header className="border-b border-line bg-surface/60 px-6 py-5">
        <h1 className="text-lg font-semibold tracking-tight text-zinc-100">API Settings</h1>
        <p className="mt-0.5 text-xs text-zinc-400">
          Configure your FastAPI token server and inspect Speech-to-Speech provider readiness.
        </p>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto max-w-3xl space-y-6">
          {/* Backend Connection Form */}
          <form onSubmit={handleSave} className="studio-panel p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <Server className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-zinc-100">Backend Connection</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="settings-api-url"
                  className="mb-1.5 block text-xs font-medium text-zinc-300"
                >
                  FastAPI Base URL
                </label>
                <input
                  id="settings-api-url"
                  type="url"
                  value={apiBaseUrl}
                  onChange={(e) => setApiBaseUrl(e.target.value)}
                  placeholder="http://localhost:8000"
                  className="studio-input font-mono text-xs"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-caller-name"
                  className="mb-1.5 block text-xs font-medium text-zinc-300"
                >
                  Default Caller Display Name
                </label>
                <input
                  id="settings-caller-name"
                  type="text"
                  value={callerName}
                  onChange={(e) => setCallerName(e.target.value)}
                  placeholder="Web Caller"
                  className="studio-input"
                />
              </div>

              <div className="flex items-end gap-2">
                <button
                  id="btn-save-settings"
                  type="submit"
                  className="btn-primary flex-1"
                >
                  {saved ? (
                    <>
                      <Check className="h-4 w-4" />
                      Saved
                    </>
                  ) : (
                    'Save Settings'
                  )}
                </button>
                <button
                  id="btn-check-health"
                  type="button"
                  onClick={handleCheckHealth}
                  disabled={checking}
                  className="btn-secondary"
                >
                  <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
                  Test
                </button>
              </div>
            </div>

            {/* Health Diagnostic Output */}
            {health && (
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Backend reachable ({health.service})
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                  <div className="rounded-lg bg-surface-elevated border border-line p-2.5">
                    <span className="block text-[11px] text-zinc-500">Provider</span>
                    <span className="font-mono text-zinc-200">{health.realtime_provider}</span>
                  </div>
                  <div className="rounded-lg bg-surface-elevated border border-line p-2.5">
                    <span className="block text-[11px] text-zinc-500">Model</span>
                    <span className="font-mono text-zinc-200 truncate block">{health.model}</span>
                  </div>
                  <div className="rounded-lg bg-surface-elevated border border-line p-2.5">
                    <span className="block text-[11px] text-zinc-500">LiveKit Keys</span>
                    <span
                      className={`font-mono ${
                        health.livekit_configured ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {health.livekit_configured ? 'Configured' : 'Missing'}
                    </span>
                  </div>
                  <div className="rounded-lg bg-surface-elevated border border-line p-2.5">
                    <span className="block text-[11px] text-zinc-500">Model Key</span>
                    <span
                      className={`font-mono ${
                        health.provider_configured ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {health.provider_configured ? 'Configured' : 'Missing'}
                    </span>
                  </div>
                </div>
                {health.missing_env.length > 0 && (
                  <p className="text-xs text-amber-300">
                    Missing in <code className="font-mono">backend/.env</code>:{' '}
                    <code className="font-mono">{health.missing_env.join(', ')}</code>
                  </p>
                )}
              </div>
            )}

            {healthError && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-200">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <span>{healthError}</span>
              </div>
            )}
          </form>

          {/* Security & Provider Swap Reference */}
          <div className="studio-panel p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <div>
                  <h2 className="text-sm font-semibold text-zinc-100">
                    Server-Side Keys &amp; Gemini Live Swap
                  </h2>
                  <p className="text-xs text-zinc-500">
                    API secrets stay strictly in <code className="font-mono">backend/.env</code> — never exposed in the browser.
                  </p>
                </div>
              </div>
              <button
                id="btn-copy-env"
                type="button"
                onClick={handleCopyEnv}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy .env
                  </>
                )}
              </button>
            </div>

            <pre className="overflow-x-auto rounded-xl border border-line bg-canvas p-4 font-mono text-xs leading-relaxed text-zinc-300">
              {ENV_SNIPPET}
            </pre>

            <p className="text-xs text-zinc-400 leading-relaxed">
              To switch from OpenAI Realtime API to <strong className="text-zinc-200">Gemini Multimodal Live API</strong> later, install{' '}
              <code className="font-mono text-zinc-200">livekit-plugins-google</code>, add{' '}
              <code className="font-mono text-zinc-200">GOOGLE_API_KEY</code> to{' '}
              <code className="font-mono text-zinc-200">backend/.env</code>, and set{' '}
              <code className="font-mono text-emerald-400">REALTIME_PROVIDER=gemini</code>. No frontend changes required.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
