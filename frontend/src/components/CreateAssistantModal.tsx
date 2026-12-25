import { useState } from 'react';
import { Building2, Sparkles, Sun, X } from 'lucide-react';
import { PROMPT_TEMPLATES, VOICE_OPTIONS } from '../data/templates';
import type { Assistant } from '../types';

interface CreateAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (assistant: Assistant) => void;
}

export function CreateAssistantModal({
  isOpen,
  onClose,
  onCreate,
}: CreateAssistantModalProps) {
  const [name, setName] = useState('');
  const [voice, setVoice] = useState('coral');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('solar_lead_qualifier');

  if (!isOpen) return null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const tpl = PROMPT_TEMPLATES.find((t) => t.id === selectedTemplateId);
    const now = new Date().toISOString();

    const finalName = name.trim() || tpl?.name.replace(' (HI/EN)', '') || 'New Voice Assistant';
    const systemPrompt =
      tpl?.systemPrompt ||
      `You are ${finalName}, a helpful, polite voice assistant speaking naturally in Hindi and English. Keep every reply concise (1 to 2 short sentences) and support natural interruptions.`;

    const newAssistant: Assistant = {
      id: `ast-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: finalName,
      systemPrompt,
      voice,
      provider: 'openai',
      model: 'gpt-realtime',
      language: tpl?.language || 'Hindi / English',
      greeting: tpl?.greeting,
      templateId: tpl?.id,
      description: tpl?.description || 'Custom realtime speech-to-speech assistant.',
      createdAt: now,
      updatedAt: now,
    };

    onCreate(newAssistant);
    setName('');
    setVoice('coral');
    setSelectedTemplateId('solar_lead_qualifier');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-assistant-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-line-strong bg-surface shadow-2xl animate-fade-in">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <div>
            <h2 id="create-assistant-title" className="text-base font-semibold text-zinc-100">
              Create Assistant
            </h2>
            <p className="text-xs text-zinc-400">
              Start from a Hindi/English template or create a blank voice agent.
            </p>
          </div>
          <button
            id="create-modal-close"
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-surface-hover hover:text-zinc-100"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {/* Assistant Name */}
          <div>
            <label
              htmlFor="new-assistant-name"
              className="mb-1.5 block text-xs font-medium text-zinc-300"
            >
              Assistant Name
            </label>
            <input
              id="new-assistant-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Pune Solar Qualifier"
              className="studio-input"
              autoFocus
            />
          </div>

          {/* Starter Template */}
          <div>
            <label className="mb-2 block text-xs font-medium text-zinc-300">
              Starter Template
            </label>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {PROMPT_TEMPLATES.map((tpl) => {
                const active = selectedTemplateId === tpl.id;
                const Icon = tpl.id === 'solar_lead_qualifier' ? Sun : Building2;
                return (
                  <button
                    key={tpl.id}
                    id={`starter-template-${tpl.id}`}
                    type="button"
                    onClick={() => {
                      setSelectedTemplateId(tpl.id);
                      setVoice(tpl.defaultVoice);
                    }}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      active
                        ? 'border-emerald-500/60 bg-emerald-500/10 text-zinc-100'
                        : 'border-line bg-surface-elevated text-zinc-400 hover:border-line-strong hover:text-zinc-200'
                    }`}
                  >
                    <Icon
                      className={`mb-2 h-4 w-4 ${active ? 'text-emerald-400' : 'text-zinc-500'}`}
                    />
                    <div className="text-xs font-medium leading-snug">
                      {tpl.id === 'solar_lead_qualifier' ? 'Solar Qualifier' : 'Real Estate'}
                    </div>
                    <div className="mt-0.5 text-[11px] text-zinc-500">HI / EN</div>
                  </button>
                );
              })}
              <button
                id="starter-template-blank"
                type="button"
                onClick={() => setSelectedTemplateId('blank')}
                className={`rounded-xl border p-3 text-left transition-all ${
                  selectedTemplateId === 'blank'
                    ? 'border-emerald-500/60 bg-emerald-500/10 text-zinc-100'
                    : 'border-line bg-surface-elevated text-zinc-400 hover:border-line-strong hover:text-zinc-200'
                }`}
              >
                <Sparkles
                  className={`mb-2 h-4 w-4 ${
                    selectedTemplateId === 'blank' ? 'text-emerald-400' : 'text-zinc-500'
                  }`}
                />
                <div className="text-xs font-medium leading-snug">Blank Agent</div>
                <div className="mt-0.5 text-[11px] text-zinc-500">Custom</div>
              </button>
            </div>
          </div>

          {/* Voice Selection */}
          <div>
            <label
              htmlFor="new-assistant-voice"
              className="mb-1.5 block text-xs font-medium text-zinc-300"
            >
              Voice
            </label>
            <select
              id="new-assistant-voice"
              value={voice}
              onChange={(e) => setVoice(e.target.value)}
              className="studio-input"
            >
              {VOICE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label} — {opt.tone} ({opt.genderHint})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-line">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button id="create-assistant-submit" type="submit" className="btn-primary">
              Create Assistant
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
