'use client';
// RESPONSIBILITY: Render the Audit & Threats operations panel with server-side search/filters, pagination, incident reporting, mitigation, and CSV export.
// FLOW: PageClient -> OperationsPanels -> hooks callbacks -> backend REST APIs

import { useState, type FormEvent } from 'react';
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
import { SuperadminTablePagination } from '@/app/frontend_superadmin/components/SuperadminTablePagination';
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
  const [sourceIp, setSourceIp] = useState('');
  const [severity, setSeverity] = useState<SecurityThreatSeverityDto>('HIGH');
  const [description, setDescription] = useState('');
  const [targetEmail, setTargetEmail] = useState('');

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

  const handleSubmitIncident = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const ok = await onReportThreat({
      severity,
      sourceIp: sourceIp.trim(),
      description: description.trim(),
      targetEmail: targetEmail.trim() || undefined,
    });
    if (ok) {
      setSourceIp('');
      setDescription('');
      setTargetEmail('');
      setShowReportForm(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h3 className="text-lg font-bold text-text-primary flex items-center gap-2">
            <AlertTriangle size={18} className="text-danger shrink-0" />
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
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-primary bg-primary text-on-primary text-xs font-semibold hover:opacity-90 motion-safe:transition-all cursor-pointer"
          >
            <Plus size={14} />
            <span>{showReportForm ? 'Close Form' : 'Report Threat'}</span>
          </button>
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover text-xs font-semibold motion-safe:transition-all cursor-pointer disabled:opacity-50"
            title="Refresh threat detection logs"
          >
            <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
          <button
            type="button"
            data-testid="superadmin-security-threats-export-csv"
            onClick={handleExportLogs}
            disabled={failedLogins.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover text-xs font-semibold motion-safe:transition-all cursor-pointer disabled:opacity-50"
            title="Download threats CSV"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => typeof window !== 'undefined' && window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover text-xs font-semibold motion-safe:transition-all cursor-pointer"
            title="Print threat detection logs"
          >
            <Printer size={14} />
            <span>Print</span>
          </button>
        </div>
      </div>

      {showReportForm && (
        <form
          onSubmit={handleSubmitIncident}
          className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-4"
        >
          <h4 className="text-sm font-bold text-text-primary">Report Security Threat Incident</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-text-secondary">Source IP Address</span>
              <input
                type="text"
                required
                value={sourceIp}
                onChange={(e) => setSourceIp(e.target.value)}
                placeholder="203.0.113.42"
                className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-border-focus"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-text-secondary">Severity</span>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as SecurityThreatSeverityDto)}
                className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-border-focus"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-text-secondary">Target Email (optional)</span>
              <input
                type="text"
                value={targetEmail}
                onChange={(e) => setTargetEmail(e.target.value)}
                placeholder="admin@libraryos.org"
                className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-border-focus"
              />
            </label>
          </div>
          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-text-secondary">Incident Description</span>
            <input
              type="text"
              required
              minLength={3}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Credential stuffing burst or brute-force attempt summary"
              className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-border-focus"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowReportForm(false)}
              className="rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Saving...' : 'Record Threat'}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by source IP, target email, or description..."
            aria-label="Search threat incidents"
            className="w-full rounded-xl border border-border bg-input pl-8 pr-3 py-1.5 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus"
          />
        </div>

        <select
          aria-label="Filter by severity"
          value={severityFilter}
          onChange={(e) => onSeverityFilterChange(e.target.value as 'ALL' | SecurityThreatSeverityDto)}
          className="rounded-xl border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus:outline-none focus:border-border-focus cursor-pointer"
        >
          <option value="ALL">All Severities</option>
          <option value="CRITICAL">CRITICAL</option>
          <option value="HIGH">HIGH</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="LOW">LOW</option>
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value as 'ALL' | 'OPEN' | 'MITIGATED')}
          className="rounded-xl border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus:outline-none focus:border-border-focus cursor-pointer"
        >
          <option value="ALL">All Statuses</option>
          <option value="OPEN">OPEN</option>
          <option value="MITIGATED">MITIGATED</option>
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-danger bg-danger-bg text-danger-text text-xs font-semibold cursor-pointer motion-safe:transition-all"
            title="Clear all filters"
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>
        )}

        <span className="text-xs text-danger-text font-medium px-2.5 py-1 rounded-lg bg-danger-bg border border-danger sm:ml-auto">
          {total} matching incidents
        </span>
      </div>

      <div className="grid gap-3.5">
        {failedLogins.map((f) => (
          <div
            key={f.id}
            className="group relative rounded-2xl border border-border bg-surface p-4 sm:p-5 motion-safe:transition-all motion-safe:duration-200 hover:border-border-focus shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className={
                  f.status === 'MITIGATED'
                    ? 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-primary'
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
                <AlertTriangle size={12} />
                <span>{f.reason}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-text-secondary bg-card px-2.5 py-1 rounded-full border border-border">
                <Clock size={12} />
                <span>{formatTimestamp(f.time)}</span>
              </span>
              {f.status === 'OPEN' && (
                <button
                  type="button"
                  disabled={mitigatingId === f.id}
                  onClick={() => void onMitigateThreat(f.id, f.ip)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-primary hover:bg-surface-hover disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle2 size={14} />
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

      <SuperadminTablePagination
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
