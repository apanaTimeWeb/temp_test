'use client';
// RESPONSIBILITY: Render the Audit & Threats operations panel with server-side search/filters, pagination, incident reporting, mitigation, and CSV export.
// FLOW: PageClient -> OperationsPanels -> hooks callbacks -> backend REST APIs

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  ShieldX,
} from 'lucide-react';
import SuperadminSecurityThreatsPagination from '@/app/frontend_superadmin/superadmin_security/security_threats/components/SuperadminSecurityThreatsPagination';
import SuperadminSecurityThreatsReportForm from '@/app/frontend_superadmin/superadmin_security/security_threats/components/SuperadminSecurityThreatsReportForm';
import type { SecurityThreatSeverityDto } from '@/app/frontend_superadmin/superadmin_security/security_threats/schemas/SuperadminSecurityThreatsSchema';
import type { SuperadminSecurityOperationsPanelsProps } from '@/app/frontend_superadmin/superadmin_security/security_threats/types/SuperadminSecurityThreatsOperationsPanelsComponentTypes';

function formatTimestamp(value: string): string {
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return value;
  return new Date(parsed).toLocaleString();
}

export default function SuperadminSecurityThreatsOperationsPanels({
  failedLogins,
  total,
  page,
  limit,
  totalPages: _totalPages,
  searchQuery,
  severityFilter,
  statusFilter,
  onSearchChange,
  onSeverityFilterChange,
  onStatusFilterChange,
  onPageChange,
  onPageSizeChange,
  onResetFilters,
  handleExportLogs,
  onRefresh,
  onReportThreat,
  onMitigateThreat,
  isSubmitting = false,
  mitigatingId = null,
}: SuperadminSecurityOperationsPanelsProps) {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showReportForm, setShowReportForm] = useState(false);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || severityFilter !== 'ALL' || statusFilter !== 'ALL';

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefresh?.();
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h3 className="text-lg font-bold text-text-primary flex items-center gap-2">
            <AlertTriangle size={18} className="text-danger-text shrink-0" aria-hidden="true" />
            <span>{tCopy('COPY.SUSPICIOUS_ACTIVITY_FAILED_LOGINS')}</span>
          </h3>
          <p className="text-xs text-text-secondary mt-1">
            {tCopy('COPY.AUTOMATED_THREAT_DETECTION_LOGS')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowReportForm((prev) => !prev)}
            className="inline-flex min-h-11 items-center gap-2 px-3.5 py-2 rounded-xl border border-primary bg-primary text-on-primary text-xs font-semibold hover:opacity-90 motion-safe:transition-all motion-safe:active:scale-[0.98] cursor-pointer"
          >
            <Plus size={14} aria-hidden="true" />
            <span>{showReportForm ? 'Close Form' : 'Report Threat'}</span>
          </button>
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            className="inline-flex min-h-11 items-center gap-2 px-3.5 py-2 rounded-xl border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover text-xs font-semibold motion-safe:transition-all motion-safe:active:scale-[0.98] cursor-pointer disabled:opacity-50"
            title="Refresh threat detection logs"
          >
            <RefreshCw size={14} className={isRefreshing ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
          <button
            type="button"
            data-testid="superadmin-security-threats-export-csv"
            onClick={handleExportLogs}
            disabled={failedLogins.length === 0}
            className="inline-flex min-h-11 items-center gap-2 px-3.5 py-2 rounded-xl border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover text-xs font-semibold motion-safe:transition-all motion-safe:active:scale-[0.98] cursor-pointer disabled:opacity-50"
            title="Download threats CSV"
          >
            <Download size={14} aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => typeof window !== 'undefined' && window.print()}
            className="inline-flex min-h-11 items-center gap-2 px-3.5 py-2 rounded-xl border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover text-xs font-semibold motion-safe:transition-all motion-safe:active:scale-[0.98] cursor-pointer"
            title="Print threat detection logs"
          >
            <Printer size={14} aria-hidden="true" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {showReportForm && (
        <SuperadminSecurityThreatsReportForm
          isSubmitting={isSubmitting}
          onSubmit={onReportThreat}
          onCancel={() => setShowReportForm(false)}
        />
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="security-threats-search"
            name="search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by source IP, target email, or description..."
            aria-label="Search threat incidents"
            className="w-full min-h-11 rounded-xl border border-border bg-input pl-8 pr-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus"
          />
        </div>

        <select
          id="security-threats-severity-filter"
          name="severityFilter"
          aria-label="Filter by severity"
          value={severityFilter}
          onChange={(e) => onSeverityFilterChange(e.target.value as 'ALL' | SecurityThreatSeverityDto)}
          className="min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-border-focus cursor-pointer"
        >
          <option value="ALL">All Severities</option>
          <option value="CRITICAL">CRITICAL</option>
          <option value="HIGH">HIGH</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="LOW">LOW</option>
        </select>

        <select
          id="security-threats-status-filter"
          name="statusFilter"
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value as 'ALL' | 'OPEN' | 'MITIGATED')}
          className="min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-border-focus cursor-pointer"
        >
          <option value="ALL">All Statuses</option>
          <option value="OPEN">OPEN</option>
          <option value="MITIGATED">MITIGATED</option>
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex min-h-11 items-center gap-1 px-3 py-2 rounded-xl border border-danger bg-danger-bg text-danger-text text-xs font-semibold cursor-pointer motion-safe:transition-all motion-safe:active:scale-[0.98]"
            title="Clear all filters"
          >
            <RotateCcw size={12} aria-hidden="true" />
            <span>Reset</span>
          </button>
        )}

        <span className="text-xs text-danger-text font-medium px-2.5 py-1 rounded-lg bg-danger-bg border border-danger sm:ml-auto tabular-nums">
          {total} matching {total === 1 ? 'incident' : 'incidents'}
        </span>
      </div>

      <div className="grid gap-3.5">
        {failedLogins.map((f) => (
          <div
            key={f.id}
            className="group relative rounded-2xl border border-border bg-surface p-4 sm:p-5 motion-safe:transition-all motion-safe:duration-200 hover:border-border-focus shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className={
                  f.status === 'MITIGATED'
                    ? 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-text-primary'
                    : 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-danger bg-danger-bg text-danger-text'
                }
              >
                {f.status === 'MITIGATED' ? (
                  <ShieldCheck size={22} aria-hidden="true" />
                ) : (
                  <ShieldX size={22} aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-text-primary font-mono flex flex-wrap items-center gap-2">
                  <span className="text-text-primary motion-safe:transition-colors">{f.ip}</span>
                  <span className="text-xs font-semibold text-danger-text bg-danger-bg px-2.5 py-0.5 rounded border border-danger">
                    {f.severity}
                  </span>
                  <span className="text-xs font-semibold text-text-secondary bg-card px-2.5 py-0.5 rounded border border-border">
                    {f.status}
                  </span>
                </h4>
                <p className="text-xs text-text-secondary mt-1">
                  {tCopy('COPY.ATTEMPTED_EMAIL')}{' '}
                  <span className="text-text-primary font-semibold">{f.user}</span> — {f.description}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start sm:self-auto md:self-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-danger bg-danger-bg px-3 py-1 text-xs font-semibold text-danger-text">
                <AlertTriangle size={12} aria-hidden="true" />
                <span>{f.reason}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-text-secondary bg-card px-2.5 py-1 rounded-full border border-border">
                <Clock size={12} aria-hidden="true" />
                <span>{formatTimestamp(f.time)}</span>
              </span>
              {f.status === 'OPEN' && (
                <button
                  type="button"
                  disabled={mitigatingId === f.id}
                  onClick={() => void onMitigateThreat(f.id, f.ip)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-50 cursor-pointer motion-safe:transition-all motion-safe:active:scale-[0.98]"
                >
                  <CheckCircle2 size={14} aria-hidden="true" />
                  <span>{mitigatingId === f.id ? 'Mitigating...' : 'Mark Mitigated'}</span>
                </button>
              )}
            </div>
          </div>
        ))}
        {failedLogins.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-sm text-text-secondary">
            No threat incidents match the current filters.
          </div>
        )}
      </div>

      <SuperadminSecurityThreatsPagination
        page={Math.max(0, page - 1)}
        pageSize={limit}
        totalItems={total}
        onPageChange={(nextPage) => onPageChange(nextPage + 1)}
        onPageSizeChange={onPageSizeChange}
        itemLabel="threat incidents"
      />
    </div>
  );
}
