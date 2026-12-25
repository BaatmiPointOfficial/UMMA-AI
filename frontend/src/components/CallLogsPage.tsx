import { useMemo, useState } from 'react';
import {
  Clock,
  FileText,
  RotateCcw,
  Search,
  Volume2,
  X,
} from 'lucide-react';
import type { CallLog, CallStatus } from '../types';

interface CallLogsPageProps {
  logs: CallLog[];
  onResetMockLogs: () => void;
}

const STATUS_STYLES: Record<CallStatus, string> = {
  'Site Visit Booked':
    'border-emerald-500/30 bg-emerald-500/12 text-emerald-300',
  Qualified: 'border-teal-500/30 bg-teal-500/12 text-teal-300',
  Completed: 'border-sky-500/30 bg-sky-500/12 text-sky-300',
  'Callback Requested': 'border-amber-500/30 bg-amber-500/12 text-amber-300',
  Missed: 'border-red-500/30 bg-red-500/12 text-red-300',
};

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatDuration(seconds: number): string {
  if (seconds <= 0) return '0s';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins > 0 ? `${mins}m ${String(secs).padStart(2, '0')}s` : `${secs}s`;
}

export function CallLogsPage({ logs, onResetMockLogs }: CallLogsPageProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedLog, setSelectedLog] = useState<CallLog | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((log) => {
      const matchesStatus = statusFilter === 'all' || log.status === statusFilter;
      const matchesQuery =
        !q ||
        log.assistantName.toLowerCase().includes(q) ||
        log.transcriptPreview.toLowerCase().includes(q) ||
        log.roomName.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [logs, search, statusFilter]);

  const stats = useMemo(() => {
    const total = logs.length;
    const booked = logs.filter((l) => l.status === 'Site Visit Booked').length;
    const connected = logs.filter((l) => l.durationSec > 0);
    const avgSec =
      connected.length > 0
        ? Math.round(connected.reduce((acc, l) => acc + l.durationSec, 0) / connected.length)
        : 0;
    return { total, booked, avgSec };
  }, [logs]);

  return (
    <div className="flex h-full flex-col overflow-hidden bg-canvas">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line bg-surface/60 px-6 py-5">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-100">Call Logs</h1>
          <p className="mt-0.5 text-xs text-zinc-400">
            Mock call history ready for database integration, plus live test calls recorded locally.
          </p>
        </div>
        <button
          id="btn-reset-logs"
          type="button"
          onClick={onResetMockLogs}
          className="btn-secondary text-xs"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Sample Logs
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
        {/* Compact Summary Row */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="studio-panel px-5 py-4">
            <p className="text-xs text-zinc-500">Total Calls</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-zinc-100 font-mono">
              {stats.total}
            </p>
          </div>
          <div className="studio-panel px-5 py-4">
            <p className="text-xs text-zinc-500">Site Visits Booked</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-emerald-400 font-mono">
              {stats.booked}
            </p>
          </div>
          <div className="studio-panel px-5 py-4">
            <p className="text-xs text-zinc-500">Avg. Call Duration</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-zinc-100 font-mono">
              {formatDuration(stats.avgSec)}
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              id="call-logs-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search assistant, transcript, or room..."
              className="studio-input pl-9 py-2 text-sm"
            />
          </div>

          <select
            id="call-logs-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="studio-input w-auto py-2 text-sm"
          >
            <option value="all">All Statuses</option>
            <option value="Site Visit Booked">Site Visit Booked</option>
            <option value="Qualified">Qualified</option>
            <option value="Completed">Completed</option>
            <option value="Callback Requested">Callback Requested</option>
            <option value="Missed">Missed</option>
          </select>
        </div>

        {/* Table */}
        <div className="studio-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-line bg-surface-elevated/80 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Assistant</th>
                  <th className="px-5 py-3">Duration</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Transcript Preview</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((log) => (
                  <tr
                    key={log.id}
                    id={`call-log-row-${log.id}`}
                    onClick={() => setSelectedLog(log)}
                    className="cursor-pointer transition-colors hover:bg-surface-hover"
                  >
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-zinc-300 font-mono">
                      {formatDate(log.date)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-zinc-100">{log.assistantName}</span>
                        {log.source === 'live' && (
                          <span className="rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                            LIVE
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] font-mono text-zinc-500">
                        voice: {log.voice}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs font-mono text-zinc-300">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-zinc-500" />
                        {formatDuration(log.durationSec)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${STATUS_STYLES[log.status]}`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="max-w-md px-5 py-3.5">
                      <p className="truncate text-xs text-zinc-400">{log.transcriptPreview}</p>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center text-sm text-zinc-500">
                      No calls match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Transcript Slide-Over Drawer */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setSelectedLog(null)}
            aria-hidden="true"
          />
          <aside
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-line-strong bg-surface shadow-2xl animate-fade-in"
            role="dialog"
            aria-label="Call transcript details"
          >
            <div className="flex items-start justify-between border-b border-line px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">
                  {selectedLog.assistantName}
                </h2>
                <p className="mt-0.5 text-xs font-mono text-zinc-500">
                  {selectedLog.roomName}
                </p>
              </div>
              <button
                id="transcript-drawer-close"
                type="button"
                onClick={() => setSelectedLog(null)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-surface-hover hover:text-zinc-100"
                aria-label="Close transcript drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3 text-xs text-zinc-400">
              <span
                className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${STATUS_STYLES[selectedLog.status]}`}
              >
                {selectedLog.status}
              </span>
              <span className="font-mono">{formatDate(selectedLog.date)}</span>
              <span>·</span>
              <span className="font-mono">{formatDuration(selectedLog.durationSec)}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 font-mono">
                <Volume2 className="h-3 w-3" />
                {selectedLog.voice}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {selectedLog.transcript.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center text-zinc-500">
                  <FileText className="mb-2 h-6 w-6 opacity-60" />
                  <p className="text-xs">{selectedLog.transcriptPreview}</p>
                </div>
              ) : (
                selectedLog.transcript.map((turn) => (
                  <div
                    key={turn.id}
                    className={`rounded-xl border p-3 text-xs leading-relaxed ${
                      turn.role === 'assistant'
                        ? 'border-line bg-surface-elevated text-zinc-200'
                        : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-100 ml-6'
                    }`}
                  >
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      {turn.role === 'assistant' ? selectedLog.assistantName : 'Caller'}
                    </p>
                    <p>{turn.text}</p>
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
