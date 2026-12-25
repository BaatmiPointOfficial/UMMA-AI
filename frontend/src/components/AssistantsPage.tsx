import { useEffect, useState } from 'react';
import {
  Building2,
  Check,
  Mic,
  Phone,
  Plus,
  Search,
  Sun,
  Trash2,
  Volume2,
  Zap,
} from 'lucide-react';
import { PROMPT_TEMPLATES, VOICE_OPTIONS } from '../data/templates';
import type { Assistant, PromptTemplate } from '../types';
import { CreateAssistantModal } from './CreateAssistantModal';

interface AssistantsPageProps {
  assistants: Assistant[];
  selectedId: string;
  onSelect: (id: string) => void;
  onCreate: (assistant: Assistant) => void;
  onUpdate: (assistant: Assistant) => void;
  onDelete: (id: string) => void;
  onTestCall: (assistant: Assistant) => void;
}

export function AssistantsPage({
  assistants,
  selectedId,
  onSelect,
  onCreate,
  onUpdate,
  onDelete,
  onTestCall,
}: AssistantsPageProps) {
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const selected = assistants.find((a) => a.id === selectedId) || assistants[0];

  const [draftName, setDraftName] = useState(selected?.name || '');
  const [draftPrompt, setDraftPrompt] = useState(selected?.systemPrompt || '');
  const [draftVoice, setDraftVoice] = useState(selected?.voice || 'coral');
  const [draftGreeting, setDraftGreeting] = useState(selected?.greeting || '');
  const [draftTemplateId, setDraftTemplateId] = useState<string | undefined>(selected?.templateId);

  useEffect(() => {
    if (!selected) return;
    setDraftName(selected.name);
    setDraftPrompt(selected.systemPrompt);
    setDraftVoice(selected.voice);
    setDraftGreeting(selected.greeting || '');
    setDraftTemplateId(selected.templateId);
    setJustSaved(false);
  }, [selected?.id]);

  const filtered = assistants.filter((a) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      a.name.toLowerCase().includes(q) ||
      a.voice.toLowerCase().includes(q) ||
      a.language.toLowerCase().includes(q)
    );
  });

  const isDirty =
    selected &&
    (draftName !== selected.name ||
      draftPrompt !== selected.systemPrompt ||
      draftVoice !== selected.voice ||
      draftGreeting !== (selected.greeting || ''));

  const handleSave = () => {
    if (!selected) return;
    onUpdate({
      ...selected,
      name: draftName.trim() || selected.name,
      systemPrompt: draftPrompt,
      voice: draftVoice,
      greeting: draftGreeting.trim() || undefined,
      templateId: draftTemplateId,
      updatedAt: new Date().toISOString(),
    });
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1800);
  };

  const handleApplyTemplate = (tpl: PromptTemplate) => {
    setDraftPrompt(tpl.systemPrompt);
    setDraftVoice(tpl.defaultVoice);
    setDraftGreeting(tpl.greeting);
    setDraftTemplateId(tpl.id);
    if (!draftName.trim() || draftName.trim().toLowerCase().includes('new voice assistant')) {
      setDraftName(tpl.name.replace(' (HI/EN)', ''));
    }
  };

  const handleTestLiveCall = () => {
    if (!selected) return;
    const latest: Assistant = {
      ...selected,
      name: draftName.trim() || selected.name,
      systemPrompt: draftPrompt,
      voice: draftVoice,
      greeting: draftGreeting.trim() || undefined,
      templateId: draftTemplateId,
      updatedAt: new Date().toISOString(),
    };
    if (isDirty) {
      onUpdate(latest);
    }
    onTestCall(latest);
  };

  return (
    <div className="flex h-full flex-col lg:flex-row">
      {/* Left List Column */}
      <div className="flex w-full flex-col border-b border-line bg-surface/50 lg:h-full lg:w-80 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-4 py-4 border-b border-line">
          <div>
            <h1 className="text-base font-semibold tracking-tight text-zinc-100">Assistants</h1>
            <p className="text-xs text-zinc-500">Saved locally in browser</p>
          </div>
          <button
            id="btn-create-assistant"
            type="button"
            onClick={() => setCreateOpen(true)}
            className="btn-primary px-3 py-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Create
          </button>
        </div>

        {/* Search */}
        <div className="px-3 py-3 border-b border-line">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              id="assistant-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search assistants..."
              className="studio-input pl-9 py-2 text-xs"
            />
          </div>
        </div>

        {/* List Items */}
        <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5 max-h-60 lg:max-h-none">
          {filtered.map((item) => {
            const active = selected?.id === item.id;
            return (
              <button
                key={item.id}
                id={`assistant-item-${item.id}`}
                type="button"
                onClick={() => onSelect(item.id)}
                className={`w-full rounded-xl border p-3 text-left transition-all ${
                  active
                    ? 'border-emerald-500/40 bg-surface-active shadow-sm'
                    : 'border-transparent bg-transparent hover:border-line hover:bg-surface-hover'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`truncate text-sm font-medium ${
                      active ? 'text-zinc-100' : 'text-zinc-300'
                    }`}
                  >
                    {item.name}
                  </span>
                  <span
                    className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${
                      active ? 'bg-emerald-400' : 'bg-zinc-600'
                    }`}
                  />
                </div>
                <div className="mt-1.5 flex items-center gap-2 text-[11px] text-zinc-500">
                  <span className="inline-flex items-center gap-1 rounded bg-surface-elevated px-1.5 py-0.5 font-mono text-zinc-400 border border-line">
                    <Volume2 className="h-2.5 w-2.5" />
                    {item.voice}
                  </span>
                  <span className="truncate">{item.language}</span>
                </div>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="px-3 py-8 text-center text-xs text-zinc-500">
              No assistants match your search.
            </div>
          )}
        </div>
      </div>

      {/* Right Editor Pane */}
      {selected ? (
        <div className="flex flex-1 flex-col overflow-hidden bg-canvas">
          {/* Editor Top Action Bar */}
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface/60 px-6 py-4 backdrop-blur-sm">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h2 className="truncate text-lg font-semibold tracking-tight text-zinc-100">
                  {draftName || 'Untitled Assistant'}
                </h2>
                {isDirty && (
                  <span className="rounded-md bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                    Unsaved changes
                  </span>
                )}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                <span className="font-mono text-[11px]">id: {selected.id}</span>
                <span className="inline-flex items-center gap-1 text-emerald-400/90">
                  <Zap className="h-3 w-3" />
                  Native Speech-to-Speech
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {assistants.length > 1 && (
                <button
                  id="btn-delete-assistant"
                  type="button"
                  onClick={() => onDelete(selected.id)}
                  className="btn-ghost px-2.5 py-2 text-zinc-400 hover:bg-red-500/10 hover:text-red-400"
                  title="Delete assistant"
                  aria-label="Delete assistant"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}

              <button
                id="btn-save-assistant"
                type="button"
                onClick={handleSave}
                disabled={!isDirty && !justSaved}
                className="btn-secondary"
              >
                {justSaved ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    Saved
                  </>
                ) : (
                  'Save Changes'
                )}
              </button>

              <button
                id="btn-test-live-call"
                type="button"
                onClick={handleTestLiveCall}
                className="btn-primary shadow-sm shadow-emerald-500/20"
              >
                <Phone className="h-4 w-4" />
                Test Live Call
              </button>
            </div>
          </header>

          {/* Scrollable Editor Form */}
          <div className="flex-1 overflow-y-auto px-6 py-6">
            <div className="mx-auto max-w-4xl space-y-6">
              {/* Row 1: Identity & Voice */}
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="studio-panel p-5">
                  <label
                    htmlFor="editor-assistant-name"
                    className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-400"
                  >
                    Assistant Name
                  </label>
                  <input
                    id="editor-assistant-name"
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder="Enter assistant name"
                    className="studio-input"
                  />
                  <p className="mt-2 text-xs text-zinc-500">
                    Passed into LiveKit room metadata for call routing and logs.
                  </p>
                </div>

                <div className="studio-panel p-5">
                  <label
                    htmlFor="editor-assistant-voice"
                    className="mb-2 flex items-center justify-between text-xs font-medium uppercase tracking-wider text-zinc-400"
                  >
                    <span>Voice Selection</span>
                    <span className="font-mono normal-case text-[11px] text-emerald-400">
                      OpenAI Realtime
                    </span>
                  </label>
                  <div className="relative">
                    <Mic className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <select
                      id="editor-assistant-voice"
                      value={draftVoice}
                      onChange={(e) => setDraftVoice(e.target.value)}
                      className="studio-input pl-9"
                    >
                      {VOICE_OPTIONS.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label} — {v.tone} ({v.genderHint})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {['alloy', 'echo', 'shimmer', 'coral'].map((quickVoice) => (
                      <button
                        key={quickVoice}
                        id={`quick-voice-${quickVoice}`}
                        type="button"
                        onClick={() => setDraftVoice(quickVoice)}
                        className={`rounded-md border px-2.5 py-1 text-[11px] font-mono capitalize transition-colors ${
                          draftVoice === quickVoice
                            ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                            : 'border-line bg-surface-elevated text-zinc-400 hover:border-line-strong hover:text-zinc-200'
                        }`}
                      >
                        {quickVoice}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Row 2: System Prompt + Quick Template Loaders */}
              <div className="studio-panel p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <label
                      htmlFor="editor-system-prompt"
                      className="block text-xs font-medium uppercase tracking-wider text-zinc-400"
                    >
                      System Prompt
                    </label>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      Defines persona, Hindi/English behavior, qualification flow, and barge-in rules.
                    </p>
                  </div>

                  {/* Quick Template Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    {PROMPT_TEMPLATES.map((tpl) => {
                      const isSolar = tpl.id === 'solar_lead_qualifier';
                      const Icon = isSolar ? Sun : Building2;
                      return (
                        <button
                          key={tpl.id}
                          id={`load-template-${tpl.id}`}
                          type="button"
                          onClick={() => handleApplyTemplate(tpl)}
                          className="btn-secondary px-3 py-1.5 text-xs"
                        >
                          <Icon
                            className={`h-3.5 w-3.5 ${
                              isSolar ? 'text-amber-400' : 'text-sky-400'
                            }`}
                          />
                          Load {isSolar ? 'Solar' : 'Real Estate'} Template
                        </button>
                      );
                    })}
                  </div>
                </div>

                <textarea
                  id="editor-system-prompt"
                  value={draftPrompt}
                  onChange={(e) => setDraftPrompt(e.target.value)}
                  rows={14}
                  placeholder="Write your voice agent instructions..."
                  className="studio-input font-mono text-[13px] leading-relaxed resize-y"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
                  <span>
                    Tip: Keep turns short (1–2 sentences) for natural &lt;500ms conversational pacing.
                  </span>
                  <span className="font-mono">{draftPrompt.length} chars</span>
                </div>
              </div>

              {/* Row 3: Optional Opening Greeting Instruction */}
              <div className="studio-panel p-5 space-y-2.5">
                <label
                  htmlFor="editor-greeting"
                  className="block text-xs font-medium uppercase tracking-wider text-zinc-400"
                >
                  Opening Greeting Trigger (Optional)
                </label>
                <input
                  id="editor-greeting"
                  type="text"
                  value={draftGreeting}
                  onChange={(e) => setDraftGreeting(e.target.value)}
                  placeholder="e.g., Greet the caller warmly in Hinglish and ask if they have 1 minute."
                  className="studio-input text-sm"
                />
                <p className="text-xs text-zinc-500">
                  Spoken immediately when the caller joins the LiveKit room.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center p-8 text-center">
          <div className="space-y-3">
            <p className="text-sm text-zinc-400">No assistant selected.</p>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" />
              Create Assistant
            </button>
          </div>
        </div>
      )}

      <CreateAssistantModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={onCreate}
      />
    </div>
  );
}
