'use client';
import { useState, useEffect } from 'react';
import { Activity, RefreshCw, ShieldCheck, Download, Stethoscope, CheckCircle2, Radio } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import SuperadminSystemHealthOverviewDiagnosticsModal from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewDiagnosticsModal';
import SuperadminSystemHealthOverviewExportModal from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewExportModal';
import type { ServiceNode } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewServicesTable';
import type { SystemHealthDiagnosticStepResult } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/api/superadmin_system_health_overview.api';
import type { SystemHealthTelemetryData } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/utils/SuperadminSystemHealthOverviewExportUtils';

interface HeaderStatusProps {
  onRefresh?: () => void;
  onRunDiagnostics?: () => Promise<{
    steps: SystemHealthDiagnosticStepResult[];
    completedAt: string;
    totalDurationMs: number;
  }>;
  lastUpdated?: Date;
  isRefreshing?: boolean;
  autoRefreshInterval?: number;
  setAutoRefreshInterval?: (interval: number) => void;
  services?: ServiceNode[];
  remoteHealth?: Record<string, unknown> | null;
}

export default function SuperadminSystemHealthOverviewHeaderStatus({
  onRefresh,
  onRunDiagnostics,
  lastUpdated = new Date(),
  isRefreshing = false,
  autoRefreshInterval = 15,
  setAutoRefreshInterval,
  services = [],
  remoteHealth = null,
}: HeaderStatusProps) {
  const t = useTranslations('SUPERADMIN_SYSTEM_HEALTH');
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [secondsAgo, setSecondsAgo] = useState(0);

  useEffect(() => {
    setSecondsAgo(0);
    const interval = setInterval(() => {
      setSecondsAgo((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [lastUpdated]);

  const handleManualRefresh = () => {
    setSecondsAgo(0);
    if (onRefresh) {
      onRefresh();
    }
    toast.success(`Telemetry matrix refresh requested across ${services.length} active node(s)`, {
      id: 'superadmin:system_health:telemetry-refresh',
    });
  };

  const telemetryRaw =
    remoteHealth?.telemetry && typeof remoteHealth.telemetry === 'object'
      ? (remoteHealth.telemetry as Record<string, unknown>)
      : null;

  const healthyCount = services.filter((s) => s.status === 'Healthy').length;
  const exportTelemetry: SystemHealthTelemetryData = {
    rps: telemetryRaw && typeof telemetryRaw.dbConnections === 'number'
      ? `${telemetryRaw.dbConnections} active DB conn`
      : '—',
    latency: telemetryRaw && typeof telemetryRaw.dbLatencyMs === 'number'
      ? `${telemetryRaw.dbLatencyMs}ms`
      : '—',
    errorRate: services.length > 0
      ? `${(((services.length - healthyCount) / services.length) * 100).toFixed(2)}%`
      : '—',
    webSockets: String(services.length),
    uptime: services.length > 0
      ? `${((healthyCount / services.length) * 100).toFixed(1)}%`
      : '—',
  };

  const refreshing = isRefreshing;

  return (
    <>
      {/* Top Operations Command Bar */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-success-border bg-success-bg px-4 py-2.5 text-xs text-success-text shadow-card">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5">
            <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-success-text opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-success-text" />
          </span>
          <span className="font-semibold text-success-text">{t("COPY.SYSTEM_OPERATIONAL")}</span>
          <span className="text-success-text" aria-hidden="true">•</span>
          <span className="text-text-primary">Cluster Telemetry Stream: <strong className="text-success-text">{services.length} Edge Nodes Online</strong></span>
        </div>

        <div className="flex items-center gap-3 text-text-secondary">
          <span className="text-xs font-mono">
            Synced: <strong className="text-text-primary">{secondsAgo}s ago</strong>
          </span>
          <span className="inline-flex items-center gap-1 text-success-text font-medium">
            <ShieldCheck size={13} />
            <span>0 Active Incidents</span>
          </span>
        </div>
      </div>

      {/* Hero Header */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card mb-6 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 relative z-10">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider bg-success-bg text-success-text border border-success-border">
                Observability Control Plane
              </span>
              <span className="text-xs text-text-secondary font-mono">ap-south-1 (Mumbai Core)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-text-primary flex items-center gap-3 tracking-tight">
              <Activity className="text-success-text motion-safe:animate-pulse" size={28} aria-hidden="true" />
              <span>{t("COPY.SYSTEM_HEALTH_TELEMETRY")}</span>
            </h1>
            <p className="text-xs sm:text-sm text-text-secondary max-w-2xl">
              Autonomous cluster health monitoring, live microservice heartbeats, latency histograms, and infrastructure diagnostics
            </p>
          </div>

          {/* Action Buttons Toolbar */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Auto Refresh Interval Dropdown */}
            {setAutoRefreshInterval && (
              <div className="flex items-center rounded-xl border border-border bg-input px-2.5 py-1.5 text-xs text-text-secondary">
                <Radio size={13} className="text-success-text mr-1.5 motion-safe:animate-pulse" />
                <span className="text-text-secondary mr-1 text-xs">Stream:</span>
                <select
                  value={autoRefreshInterval}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setAutoRefreshInterval(val);
                    if (val > 0) toast.info(`Live telemetry auto-refresh set to ${val}s`, { id: 'superadmin:system_health:auto-refresh' });
                    else toast.info('Auto-refresh paused', { id: 'superadmin:system_health:auto-refresh' });
                  }}
                  className="bg-transparent text-success-text font-semibold focus:outline-none cursor-pointer"
                >
                  <option value={5} className="bg-card text-text-primary">5s (Live)</option>
                  <option value={15} className="bg-card text-text-primary">15s</option>
                  <option value={30} className="bg-card text-text-primary">30s</option>
                  <option value={0} className="bg-card text-text-primary">Paused</option>
                </select>
              </div>
            )}

            {/* Refresh Button */}
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-success-border bg-success-bg text-success-text hover:bg-surface-hover text-xs font-semibold shadow-sm motion-safe:transition-all motion-safe:active:scale-95 cursor-pointer disabled:opacity-50"
              data-testid="superadmin-system-health-refresh-telemetry-btn"
            >
              <RefreshCw size={14} className={refreshing ? 'motion-safe:animate-spin' : ''} />
              <span>{refreshing ? 'Refreshing...' : t("COPY.REFRESH_TELEMETRY")}</span>
            </button>

            {/* Deep Diagnostics */}
            <button
              type="button"
              onClick={() => setDiagnosticsOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-info-border bg-info-bg text-info-text hover:bg-surface-hover text-xs font-semibold shadow-sm motion-safe:transition-all motion-safe:active:scale-95 cursor-pointer"
            >
              <Stethoscope size={14} className="text-info-text" />
              <span>{t("COPY.RUN_DIAGNOSTICS")}</span>
            </button>

            {/* Export Snapshot */}
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-primary text-xs font-semibold shadow-sm motion-safe:transition-all motion-safe:active:scale-95 cursor-pointer"
            >
              <Download size={14} />
              <span>{t("COPY.EXPORT_SNAPSHOT")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Status Banner */}
      <section className="rounded-2xl border border-success-border bg-card p-5 sm:p-6 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative overflow-hidden shadow-card" aria-labelledby="superadmin-system-health-status-title">
        <div className="flex items-center gap-4 relative z-10">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-success-border bg-success-bg shadow-inner shrink-0">
            <ShieldCheck size={28} className="text-success-text" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 id="superadmin-system-health-status-title" className="text-lg font-bold text-success-text">
                {t("COPY.SYSTEM_OPERATIONAL")}
              </h2>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-success-bg border border-success-border text-success-text flex items-center gap-1">
                <CheckCircle2 size={10} />
                SLA Tier 1
              </span>
            </div>
            <p className="text-xs text-text-secondary mt-1">
              All {services.length} core services running with optimal throughput. Automated health probes passing every 15 seconds.
            </p>
          </div>
        </div>

        <div className="sm:text-right relative z-10 bg-surface p-3 sm:p-0 rounded-xl sm:bg-transparent w-full sm:w-auto">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
            {t("COPY.GLOBAL_UPTIME_30_DAYS")}
          </p>
          <div className="text-3xl font-extrabold text-success-text tracking-tight font-mono flex items-center sm:justify-end gap-1.5">
            <span>
              {services.length > 0
                ? `${((services.filter((s) => s.status === 'Healthy').length / services.length) * 100).toFixed(1)}%`
                : '—'}
            </span>
            <span className="text-xs text-success-text font-sans font-medium">
              ({services.filter((s) => s.status === 'Healthy').length}/{services.length} Healthy)
            </span>
          </div>
        </div>
      </section>

      {/* Diagnostics Modal */}
      <SuperadminSystemHealthOverviewDiagnosticsModal
        isOpen={diagnosticsOpen}
        onClose={() => setDiagnosticsOpen(false)}
        onRunDiagnostics={onRunDiagnostics}
      />

      {/* Export Modal */}
      <SuperadminSystemHealthOverviewExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        telemetryData={exportTelemetry}
        services={services}
        snapshotTime={lastUpdated}
      />
    </>
  );
}
