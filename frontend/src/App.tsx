import { useEffect, useState } from 'react';
import { ApiSettingsPage } from './components/ApiSettingsPage';
import { AssistantsPage } from './components/AssistantsPage';
import { CallLogsPage } from './components/CallLogsPage';
import { LiveCallModal } from './components/LiveCallModal';
import { Sidebar } from './components/Sidebar';
import { checkBackendHealth } from './services/api';
import {
  appendCallLog,
  loadApiSettings,
  loadAssistants,
  loadCallLogs,
  resetCallLogs,
  saveApiSettings,
  saveAssistants,
} from './services/storage';
import type {
  ApiSettings,
  Assistant,
  CallLog,
  HealthResponse,
  NavSection,
} from './types';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('assistants');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [assistants, setAssistants] = useState<Assistant[]>(() => loadAssistants());
  const [selectedAssistantId, setSelectedAssistantId] = useState<string>(
    () => loadAssistants()[0]?.id || ''
  );
  const [callLogs, setCallLogs] = useState<CallLog[]>(() => loadCallLogs());
  const [settings, setSettings] = useState<ApiSettings>(() => loadApiSettings());

  const [activeCallAssistant, setActiveCallAssistant] = useState<Assistant | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [backendHealthy, setBackendHealthy] = useState<boolean | null>(null);

  // Persist assistants in localStorage on every change
  useEffect(() => {
    saveAssistants(assistants);
  }, [assistants]);

  // Initial backend health probe (non-blocking)
  useEffect(() => {
    let cancelled = false;
    checkBackendHealth(settings.apiBaseUrl)
      .then((res) => {
        if (!cancelled) {
          setHealth(res);
          setBackendHealthy(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHealth(null);
          setBackendHealthy(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [settings.apiBaseUrl]);

  const handleCreateAssistant = (newAssistant: Assistant) => {
    setAssistants((prev) => [newAssistant, ...prev]);
    setSelectedAssistantId(newAssistant.id);
  };

  const handleUpdateAssistant = (updated: Assistant) => {
    setAssistants((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  const handleDeleteAssistant = (id: string) => {
    setAssistants((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (selectedAssistantId === id) {
        setSelectedAssistantId(next[0]?.id || '');
      }
      return next;
    });
  };

  const handleSaveSettings = (next: ApiSettings) => {
    setSettings(next);
    saveApiSettings(next);
  };

  const handleCallSaved = (newLog: CallLog) => {
    setCallLogs(appendCallLog(newLog));
  };

  const handleResetMockLogs = () => {
    setCallLogs(resetCallLogs());
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-canvas lg:flex-row">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        assistantCount={assistants.length}
        callLogCount={callLogs.length}
        backendHealthy={backendHealthy}
        activeProvider={health?.realtime_provider || settings.defaultProvider}
        mobileOpen={mobileMenuOpen}
        onToggleMobile={() => setMobileMenuOpen((v) => !v)}
      />

      <main className="flex-1 min-w-0 min-h-0 overflow-hidden">
        {activeSection === 'assistants' && (
          <AssistantsPage
            assistants={assistants}
            selectedId={selectedAssistantId}
            onSelect={setSelectedAssistantId}
            onCreate={handleCreateAssistant}
            onUpdate={handleUpdateAssistant}
            onDelete={handleDeleteAssistant}
            onTestCall={(assistant) => setActiveCallAssistant(assistant)}
          />
        )}

        {activeSection === 'call-logs' && (
          <CallLogsPage logs={callLogs} onResetMockLogs={handleResetMockLogs} />
        )}

        {activeSection === 'api-settings' && (
          <ApiSettingsPage
            settings={settings}
            onSaveSettings={handleSaveSettings}
            onHealthUpdate={(res) => {
              setHealth(res);
              setBackendHealthy(res !== null);
            }}
          />
        )}
      </main>

      <LiveCallModal
        assistant={activeCallAssistant}
        settings={settings}
        onClose={() => setActiveCallAssistant(null)}
        onCallSaved={handleCallSaved}
      />
    </div>
  );
}
