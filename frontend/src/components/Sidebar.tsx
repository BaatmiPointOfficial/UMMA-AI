import {
  Activity,
  Bot,
  Menu,
  PhoneCall,
  Settings,
  X,
} from 'lucide-react';
import type { NavSection, RealtimeProvider } from '../types';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  assistantCount: number;
  callLogCount: number;
  backendHealthy: boolean | null;
  activeProvider: RealtimeProvider;
  mobileOpen: boolean;
  onToggleMobile: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof Bot }[] = [
  { id: 'assistants', label: 'Assistants', icon: Bot },
  { id: 'call-logs', label: 'Call Logs', icon: PhoneCall },
  { id: 'api-settings', label: 'API Settings', icon: Settings },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  assistantCount,
  callLogCount,
  backendHealthy,
  activeProvider,
  mobileOpen,
  onToggleMobile,
}: SidebarProps) {
  const sidebarContent = (
    <div className="flex h-full flex-col bg-surface border-r border-line">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-line">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <Activity className="h-4 w-4" strokeWidth={2.2} />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold tracking-tight text-zinc-100">
                UMMA-AI
              </span>
              <span className="rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider bg-surface-elevated text-zinc-400 border border-line">
                MVP
              </span>
            </div>
            <p className="text-[11px] text-zinc-500">Realtime Voice Studio</p>
          </div>
        </div>
        <button
          id="mobile-sidebar-close"
          type="button"
          onClick={onToggleMobile}
          className="rounded-lg p-1.5 text-zinc-400 hover:bg-surface-hover hover:text-zinc-100 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 p-3" aria-label="Primary Navigation">
        <p className="px-3 pb-2 pt-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
          Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          const badge =
            item.id === 'assistants'
              ? assistantCount
              : item.id === 'call-logs'
                ? callLogCount
                : null;

          return (
            <button
              key={item.id}
              id={`nav-${item.id}`}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                if (mobileOpen) onToggleMobile();
              }}
              className={`group flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-surface-active text-zinc-100 border border-line-strong'
                  : 'text-zinc-400 border border-transparent hover:bg-surface-hover hover:text-zinc-200'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 transition-colors ${
                    isActive ? 'text-emerald-400' : 'text-zinc-500 group-hover:text-zinc-300'
                  }`}
                />
                {item.label}
              </span>
              {badge !== null && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[11px] font-mono ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-surface-elevated text-zinc-500'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Architecture Footer */}
      <div className="border-t border-line p-4 space-y-3">
        <div className="rounded-lg bg-surface-elevated border border-line p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-400">Engine</span>
            <span className="font-mono text-[11px] text-emerald-400">
              {activeProvider === 'gemini' ? 'Gemini Live' : 'OpenAI Realtime'}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-400">Pipeline</span>
            <span className="font-mono text-[11px] text-zinc-300">Native S2S</span>
          </div>
          <div className="flex items-center justify-between text-xs pt-1 border-t border-line">
            <span className="text-zinc-400">Backend</span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  backendHealthy === true
                    ? 'bg-emerald-400'
                    : backendHealthy === false
                      ? 'bg-amber-400'
                      : 'bg-zinc-500'
                }`}
              />
              <span
                className={
                  backendHealthy === true
                    ? 'text-emerald-300'
                    : backendHealthy === false
                      ? 'text-amber-300'
                      : 'text-zinc-400'
                }
              >
                {backendHealthy === true
                  ? 'Connected'
                  : backendHealthy === false
                    ? 'Offline'
                    : 'Checking…'}
              </span>
            </span>
          </div>
        </div>
        <p className="px-1 text-[11px] text-zinc-500">
          Target latency &lt;500ms · WebRTC via LiveKit
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header Bar */}
      <div className="flex h-14 items-center justify-between border-b border-line bg-surface px-4 lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <Activity className="h-3.5 w-3.5" />
          </div>
          <span className="text-sm font-semibold text-zinc-100">UMMA-AI</span>
        </div>
        <button
          id="mobile-sidebar-open"
          type="button"
          onClick={onToggleMobile}
          className="rounded-lg p-2 text-zinc-300 hover:bg-surface-hover"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Desktop Rail */}
      <aside className="hidden w-64 shrink-0 lg:block h-full">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onToggleMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-64 max-w-[80vw]">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
}
