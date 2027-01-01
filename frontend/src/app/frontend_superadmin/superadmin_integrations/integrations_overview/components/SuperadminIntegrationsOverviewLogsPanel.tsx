'use client';

import { SuperadminIntegrationsOverviewPagination } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/components/SuperadminIntegrationsOverviewPagination';
// components/SuperadminIntegrationsOverviewLogsPanel.tsx
// RESPONSIBILITY: Render searchable live integration logs and inspect HTTP request/response payloads.
// DATA FLOW: Logs array -> SuperadminIntegrationsOverviewLogsPanel -> Inspector Modal.
import { Activity, Copy, Eye, Filter, Search, X } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { IntegrationLogItem } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';
import {
  formatLatency,
  formatRelativeTimestamp,
  formatStatusCodeBadge,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/superadmin_integrations_overviewFormatters';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface SuperadminIntegrationsOverviewLogsPanelProps {
  logs: IntegrationLogItem[];
  selectedLog: IntegrationLogItem | null;
  onSelectLog: (log: IntegrationLogItem | null) => void;
}

export const SuperadminIntegrationsOverviewLogsPanel: React.FC<
  SuperadminIntegrationsOverviewLogsPanelProps
> = ({ logs, selectedLog, onSelectLog }) => {
  const [filterProvider, setFilterProvider] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => () => { if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current); }, []);

  const handleCopy = (text: string, section: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(section);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedSection(null), 2000);
  };

  const providersList = useMemo(() => {
    const set = new Set<string>();
    logs.forEach((l) => set.add(l.provider));
    return Array.from(set);
  }, [logs]);

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      const matchProvider = filterProvider === 'all' || l.provider === filterProvider;
      const matchSearch =
        search.trim() === '' ||
        l.endpoint.toLowerCase().includes(search.toLowerCase()) ||
        l.requestId.toLowerCase().includes(search.toLowerCase()) ||
        l.provider.toLowerCase().includes(search.toLowerCase());
      return matchProvider && matchSearch;
    });
  }, [logs, filterProvider, search]);

  const paginatedLogs = useMemo(() => {
    return filteredLogs.slice(page * pageSize, (page + 1) * pageSize);
  }, [filteredLogs, page, pageSize]);

  return (
    <div className="space-y-4" data-testid="superadmin-integration-logs-panel">
      {/* Search & Provider Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Filter size={15} className="text-text-secondary" />
          <select id="sup-integrations-overview-logs-panel-filter-provider" name="sup-integrations-overview-logs-panel-filter-provider"
            value={filterProvider}
            onChange={(e) => { setFilterProvider(e.target.value); setPage(0); }}
            aria-label="Filter logs by provider"
            className="rounded-xl border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <option value="all">All Providers</option>
            {providersList.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full sm:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
          <input id="sup-integrations-overview-logs-panel-search" name="sup-integrations-overview-logs-panel-search" maxLength={100}
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            placeholder="Search endpoint, request ID..."
            aria-label="Search integration logs"
            className="w-full rounded-xl border border-border bg-input pl-9 pr-3 py-1.5 text-xs text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-card">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface border-b border-border font-semibold text-text-secondary whitespace-nowrap">
              <tr>
                <th scope="col" className="px-4 py-3">Timestamp</th>
                <th scope="col" className="px-4 py-3">Provider</th>
                <th scope="col" className="px-4 py-3">Direction</th>
                <th scope="col" className="px-4 py-3">Method & Endpoint</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Latency</th>
                <th scope="col" className="px-4 py-3 text-right">Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-text-secondary">
                    No integration log entries match the filter criteria.
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((log) => {
                  const statusInfo = formatStatusCodeBadge(log.statusCode);
                  const latencyInfo = formatLatency(log.latencyMs);
                  return (
                    <tr
                      key={log.id}
                      className="hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
                      onClick={() => onSelectLog(log)}
                    >
                      <td className="px-4 py-3 font-mono text-xs text-text-secondary whitespace-nowrap">
                        {formatRelativeTimestamp(log.timestamp)}
                      </td>
                      <td className="px-4 py-3 font-medium text-text-primary whitespace-nowrap">
                        {log.provider}
                      </td>
                      <td className="px-4 py-3">
                        <span className="capitalize text-xs px-2 py-0.5 rounded-md bg-surface border border-border text-text-primary font-mono">
                          {log.direction}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-text-primary">
                        <span className="font-bold text-purple-text mr-1.5">{log.method}</span>
                        <span>{log.endpoint}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full font-semibold text-xs ${statusInfo.bgClass} ${statusInfo.textClass}`}>
                          {statusInfo.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-md font-mono text-xs ${latencyInfo.bgClass} ${latencyInfo.textClass}`}>
                          {latencyInfo.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectLog(log);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-border bg-surface text-text-primary hover:bg-surface-hover text-xs font-medium cursor-pointer motion-safe:transition-colors"
                        >
                          <Eye size={12} /> Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <SuperadminIntegrationsOverviewPagination
          page={page}
          pageSize={pageSize}
          totalItems={filteredLogs.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          itemLabel="integration logs"
        />
      </div>

      {/* Payload Inspector Modal */}
      {selectedLog && (
        <ModalPortal><div
          className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="integration-log-inspector-title"
        >
          <div className="relative w-full max-w-2xl rounded-2xl border border-border bg-overlay p-6 shadow-dialog text-text-primary motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-150">
            <div className="flex items-start justify-between pb-3 border-b border-border">
              <div>
                <h3 id="integration-log-inspector-title" className="text-sm font-bold text-text-primary flex items-center gap-2">
                  <Activity size={16} className="text-purple-text" />
                  Integration Log Payload Inspector
                </h3>
                <p className="text-xs font-mono text-text-secondary mt-0.5">Request ID: {selectedLog.requestId}</p>
              </div>
              <button
                type="button"
                onClick={() => onSelectLog(null)}
                aria-label="Close payload inspector"
                className="text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-lg cursor-pointer motion-safe:transition-colors p-1"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs max-h-[70vh] overflow-y-auto pr-1">
              {/* Metadata row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-xl border border-border bg-surface p-3 font-mono text-xs">
                <div>
                  <span className="text-text-secondary block text-xs">Provider:</span>
                  <span className="font-semibold text-text-primary">{selectedLog.provider}</span>
                </div>
                <div>
                  <span className="text-text-secondary block text-xs">Method:</span>
                  <span className="font-semibold text-purple-text">{selectedLog.method}</span>
                </div>
                <div>
                  <span className="text-text-secondary block text-xs">Status:</span>
                  <span className="font-semibold text-text-primary">{selectedLog.statusCode}</span>
                </div>
                <div>
                  <span className="text-text-secondary block text-xs">Latency:</span>
                  <span className="font-semibold text-text-primary">{selectedLog.latencyMs} ms</span>
                </div>
              </div>

              {/* Request Payload */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-text-primary">Request Payload Body</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(selectedLog.requestPayload, 'req')}
                    className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-text-primary cursor-pointer"
                  >
                    <Copy size={11} /> {copiedSection === 'req' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="w-full rounded-xl border border-border bg-surface p-3 font-mono text-xs text-purple-text overflow-x-auto">
                  {selectedLog.requestPayload}
                </pre>
              </div>

              {/* Response Payload */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-text-primary">Response Payload Body</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(selectedLog.responsePayload, 'res')}
                    className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-text-primary cursor-pointer"
                  >
                    <Copy size={11} /> {copiedSection === 'res' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="w-full rounded-xl border border-border bg-surface p-3 font-mono text-xs text-purple-text overflow-x-auto">
                  {selectedLog.responsePayload}
                </pre>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-border flex justify-end">
              <button
                type="button"
                onClick={() => onSelectLog(null)}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-semibold text-xs shadow-card cursor-pointer motion-safe:transition-colors"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div></ModalPortal>
      )}
    </div>
  );
};
