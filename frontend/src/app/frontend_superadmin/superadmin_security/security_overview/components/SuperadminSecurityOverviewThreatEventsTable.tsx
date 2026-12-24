// components/SuperadminSecurityOverviewThreatEventsTable.tsx
// RESPONSIBILITY: Display live security threat telemetry, severity badges, action taken, and interactive pagination.
'use client';

import {
  Activity,
  AlertTriangle,
  Ban,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
  ShieldAlert,
} from 'lucide-react';
import React, { useMemo } from 'react';

export interface ThreatEvent {
  id: string;
  timestamp: string;
  event: string;
  originIp: string;
  location: string;
  targetUser: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  actionTaken: string;
  status: 'Blocked' | 'Mitigated' | 'Monitoring';
}

interface SuperadminSecurityOverviewThreatEventsTableProps {
  events: ThreatEvent[];
  threatSearch: string;
  searchQuery?: string;
  onSearchChange: (q: string) => void;
  severityFilter: string;
  onSeverityChange: (sev: string) => void;
  page: number;
  onPageChange: (p: number) => void;
  pageSize: number;
  onPageSizeChange: (sz: number) => void;
  onExportCsv: () => void;
}

export const SuperadminSecurityOverviewThreatEventsTable: React.FC<
  SuperadminSecurityOverviewThreatEventsTableProps
> = ({
  events,
  threatSearch,
  searchQuery,
  onSearchChange,
  severityFilter,
  onSeverityChange,
  page,
  onPageChange,
  pageSize,
  onPageSizeChange,
  onExportCsv,
}) => {
  const effectiveSearch = searchQuery ?? threatSearch;
  const filteredThreats = useMemo(() => {
    return events.filter((e) => {
      const matchSeverity = severityFilter === 'All' || e.severity === severityFilter;
      const q = effectiveSearch.toLowerCase();
      const matchSearch =
        !q ||
        e.id.toLowerCase().includes(q) ||
        e.event.toLowerCase().includes(q) ||
        e.originIp.toLowerCase().includes(q) ||
        e.targetUser.toLowerCase().includes(q);
      return matchSeverity && matchSearch;
    });
  }, [events, effectiveSearch, severityFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredThreats.length / pageSize));
  const paginatedThreats = useMemo(() => {
    const start = page * pageSize;
    return filteredThreats.slice(start, start + pageSize);
  }, [filteredThreats, page, pageSize]);

  return (
    <section id="threat-events-section" className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden scroll-mt-6">
      {/* Header toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 border-b border-border bg-surface">
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-bold text-text-primary flex items-center gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-danger-bg border border-danger text-danger-text">
              <ShieldAlert size={16} aria-hidden="true" />
            </div>
            <span>Live Security Threat Telemetry &amp; Intrusion Log</span>
          </h2>
          <p className="text-xs text-text-secondary mt-1">
            Real-time heuristic anomaly detection, rate-limiting violations, and perimeter firewall blocks
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
              aria-hidden="true"
            />
            <input id="security-overview-threat-search" name="threatSearch" maxLength={100}
              type="search"
              aria-label="Search security events"
              placeholder="Search event, IP, user..."
              value={threatSearch}
              onChange={(e) => {
                onSearchChange(e.target.value);
                onPageChange(0);
              }}
              className="min-h-11 pl-8 pr-3 py-2 rounded-xl border border-border bg-input text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-focus-ring w-full sm:w-56"
            />
          </div>

          <select
            id="security-overview-severity-filter"
            name="severityFilter"
            aria-label="Filter by severity"
            value={severityFilter}
            onChange={(e) => {
              onSeverityChange(e.target.value);
              onPageChange(0);
            }}
            className="min-h-11 px-3 py-2 rounded-xl border border-border bg-input text-xs text-text-primary focus:outline-none focus:border-border-focus"
          >
            <option value="All">All Severities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-primary-subtle hover:bg-primary hover:text-on-primary text-primary-text text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs motion-safe:active:scale-[0.98]"
          >
            <Download size={13} aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="w-full overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="whitespace-nowrap">
            <tr className="border-b border-border bg-surface text-text-secondary font-semibold uppercase tracking-wider text-xs">
              <th scope="col" className="px-5 py-3.5">Event ID &amp; Time</th>
              <th scope="col" className="px-5 py-3.5">Triggered Security Event</th>
              <th scope="col" className="px-5 py-3.5">Origin IP &amp; Geo</th>
              <th scope="col" className="px-5 py-3.5">Target Scope</th>
              <th scope="col" className="px-5 py-3.5">Severity</th>
              <th scope="col" className="px-5 py-3.5 text-right">Enforced Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paginatedThreats.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-text-secondary text-xs">
                  No security incidents match the active filter criteria.
                </td>
              </tr>
            ) : (
              paginatedThreats.map((e) => (
                <tr key={e.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <span className="font-mono font-bold text-text-primary text-xs block">{e.id}</span>
                    <span className="text-xs text-text-secondary font-mono">{e.timestamp}</span>
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-text-primary">
                    <div className="flex items-center gap-2">
                      {e.status === 'Blocked' ? (
                        <Ban size={14} className="text-danger-text shrink-0" />
                      ) : e.status === 'Mitigated' ? (
                        <AlertTriangle size={14} className="text-warning-text shrink-0" />
                      ) : (
                        <Activity size={14} className="text-info-text shrink-0" />
                      )}
                      <span>{e.event}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <span className="font-mono font-semibold text-primary-text text-xs block">{e.originIp}</span>
                    <span className="text-xs text-text-secondary">{e.location}</span>
                  </td>
                  <td className="px-5 py-3.5 text-text-secondary font-mono text-xs whitespace-nowrap">{e.targetUser}</td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                        e.severity === 'Critical'
                          ? 'bg-danger-bg text-danger-text border-danger'
                          : e.severity === 'High'
                          ? 'bg-warning-bg text-warning-text border-warning'
                          : e.severity === 'Medium'
                          ? 'bg-info-bg text-info-text border-border'
                          : 'bg-surface text-text-secondary border-border'
                      }`}
                    >
                      {e.severity}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-xs text-success-text bg-success-bg px-2.5 py-1 rounded-full border border-success">
                      <CheckCircle size={12} />
                      <span>{e.actionTaken}</span>
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3.5 border-t border-border bg-surface text-xs text-text-secondary">
        <span>
          Showing {filteredThreats.length === 0 ? 0 : page * pageSize + 1} to{' '}
          {Math.min((page + 1) * pageSize, filteredThreats.length)} of {filteredThreats.length} events
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="inline-flex min-h-11 items-center gap-1 px-3 py-2 rounded-xl border border-border bg-card text-text-primary hover:bg-surface-hover disabled:opacity-30 disabled:cursor-not-allowed text-xs font-semibold cursor-pointer motion-safe:transition-all shadow-xs motion-safe:active:scale-[0.98]"
            disabled={page === 0}
            onClick={() => onPageChange(Math.max(0, page - 1))}
          >
            <ChevronLeft size={14} aria-hidden="true" />
            <span>Prev</span>
          </button>

          <span className="font-mono text-xs text-text-primary px-2">
            Page {page + 1} of {totalPages}
          </span>

          <button
            type="button"
            className="inline-flex min-h-11 items-center gap-1 px-3 py-2 rounded-xl border border-border bg-card text-text-primary hover:bg-surface-hover disabled:opacity-30 disabled:cursor-not-allowed text-xs font-semibold cursor-pointer motion-safe:transition-all shadow-xs motion-safe:active:scale-[0.98]"
            disabled={page + 1 >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages - 1, page + 1))}
          >
            <span>Next</span>
            <ChevronRight size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
};
