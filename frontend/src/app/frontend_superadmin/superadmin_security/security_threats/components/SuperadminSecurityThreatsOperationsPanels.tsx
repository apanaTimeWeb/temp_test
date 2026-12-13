'use client';
/** Responsibility: render only the Security Threats leaf's reachable Audit & Threats preview panel. */
/** Data-Flow: local sample failed-login fixture -> escaped React text rendering -> explicit sample-only CSV export. */
import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import {
  Download,
  ShieldAlert,
  ShieldX,
  Clock,
  AlertTriangle,
  Search,
  X,
  RotateCcw,
  RotateCw,
  Printer,
} from 'lucide-react';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import type { SuperadminSecurityOperationsPanelsProps } from '@/app/frontend_superadmin/superadmin_security/security_threats/types/SuperadminSecurityThreatsOperationsPanelsComponentTypes';

/** Displays sample threat records. No policy, firewall, API-key, or session mutation is performed here. */
export default function SuperadminSecurityThreatsOperationsPanels({ failedLogins, handleExportLogs }: SuperadminSecurityOperationsPanelsProps) {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');

  const [searchQuery, setSearchQuery] = useState('');
  const [reasonFilter, setReasonFilter] = useState('all');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const distinctReasons = useMemo(() => {
    return Array.from(new Set(failedLogins.map((f) => f.reason)));
  }, [failedLogins]);

  const filteredLogins = useMemo(() => {
    return failedLogins.filter((f) => {
      if (reasonFilter !== 'all' && f.reason !== reasonFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchesIp = f.ip.toLowerCase().includes(q);
        const matchesUser = f.user.toLowerCase().includes(q);
        if (!matchesIp && !matchesUser) return false;
      }
      return true;
    });
  }, [failedLogins, reasonFilter, searchQuery]);

  const refreshTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
    };
  }, []);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    if (refreshTimerRef.current !== null) {
      window.clearTimeout(refreshTimerRef.current);
    }
    refreshTimerRef.current = window.setTimeout(() => {
      refreshTimerRef.current = null;
      setIsRefreshing(false);
      toast.success('Threat radar telemetry refreshed from WAF clusters', {
        id: 'superadmin:security:threats:refresh',
      });
    }, 450);
  }, []);

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setReasonFilter('all');
  }, []);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const hasActiveFilters = searchQuery.trim() !== '' || reasonFilter !== 'all';

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 motion-safe:animate-fade-in motion-reduce:animate-none space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-danger-text mb-1 flex items-center gap-2">
            <ShieldAlert size={20} className="shrink-0" />
            <span>{tCopy("COPY.SUSPICIOUS_ACTIVITY_FAILED_LOGINS")}</span>
          </h2>
          <p className="text-xs sm:text-sm text-text-secondary">{tCopy("COPY.AUTOMATED_THREAT_DETECTION_LOGS")}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-danger/30 bg-danger-bg text-danger-text hover:bg-danger/20 text-xs font-semibold cursor-pointer motion-safe:transition-all disabled:opacity-50"
            title="Refresh threat telemetry"
          >
            <RotateCw size={13} className={isRefreshing ? 'motion-safe:animate-spin' : ''} />
            <span>Refresh</span>
          </button>

          <button
            className="inline-flex items-center gap-1.5 rounded-xl bg-danger hover:bg-danger/90 px-3.5 py-2 text-xs font-bold text-on-danger shadow-card motion-safe:transition-all active:scale-[0.98] cursor-pointer"
            type="button"
            onClick={handleExportLogs}
            data-testid="superadmin-security-security-operations-panels-export-sample-logs-csv-9"
            title="Export threat log entries to CSV"
          >
            <Download size={13} />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-surface text-text-primary hover:bg-surface-hover text-xs font-semibold cursor-pointer motion-safe:transition-all"
            title="Print Incident Response Report"
          >
            <Printer size={13} className="text-text-secondary" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3.5 rounded-2xl border border-border bg-surface flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-danger-text pointer-events-none" />
          <input
            type="search"
            aria-label="Search flagged IP or attempted email"
            placeholder="Search flagged IP, attempted email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-1.5 text-xs rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-focus-ring"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary cursor-pointer"
              aria-label="Clear search"
              title="Clear search"
            >
              <X size={12} />
            </button>
          )}
        </div>

        <select
          aria-label="Filter by incident reason"
          value={reasonFilter}
          onChange={(e) => setReasonFilter(e.target.value)}
          className="rounded-xl border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus:outline-none focus:border-border-focus cursor-pointer"
        >
          <option value="all">All Incident Reasons</option>
          {distinctReasons.map((r) => (
            <option key={r} value={r}>
              {tCopy(`COPY.${r}`)}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-danger/30 bg-danger-bg text-danger-text hover:bg-danger/20 text-xs font-semibold cursor-pointer motion-safe:transition-all"
            title="Clear all filters"
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>
        )}

        <span className="text-xs text-danger-text font-medium px-2.5 py-1 rounded-lg bg-danger-bg border border-danger/30 sm:ml-auto">
          {filteredLogins.length} of {failedLogins.length} incidents
        </span>
      </div>

      <div className="grid gap-3.5">
        {filteredLogins.map((f) => (
          <div
            key={f.id}
            className="group relative rounded-2xl border border-border bg-surface p-4 sm:p-5 motion-safe:transition-all motion-safe:duration-200 hover:border-border-focus shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-danger/30 bg-danger-bg text-danger-text">
                <ShieldX size={22} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-text-primary font-mono flex flex-wrap items-center gap-2">
                  <span className="text-text-primary motion-safe:transition-colors">{f.ip}</span>
                  <span className="text-xs font-semibold text-danger-text bg-danger-bg px-2.5 py-0.5 rounded border border-danger/30 shadow-xs">
                    Flagged Source
                  </span>
                </h4>
                <p className="text-xs text-text-secondary mt-1">
                  {tCopy("COPY.ATTEMPTED_EMAIL")} <span className="text-text-primary font-semibold">{f.user}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start sm:self-auto md:self-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-danger/30 bg-danger-bg px-3 py-1 text-xs font-semibold text-danger-text shadow-xs">
                <AlertTriangle size={12} />
                <span>{tCopy(`COPY.${f.reason}`)}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-text-secondary bg-card px-2.5 py-1 rounded-full border border-border">
                <Clock size={12} />
                <span>{tCopy(`COPY.${f.time}`)}</span>
              </span>
            </div>
          </div>
        ))}
        {filteredLogins.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-sm text-text-secondary">
            No threat incidents match the current filters.
          </div>
        )}
      </div>
    </div>
  );
}
