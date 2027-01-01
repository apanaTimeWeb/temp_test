'use client';
import { useState, useEffect } from 'react';
import { Activity, AlertTriangle, RefreshCw, ShieldCheck, Download, Stethoscope, CheckCircle2, Radio } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import SuperadminSystemHealthOverviewDiagnosticsModal from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewDiagnosticsModal';
import SuperadminSystemHealthOverviewExportModal from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewExportModal';
import type { ServiceNode } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewServicesTable';
import type { SystemHealthDiagnosticStepResult } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/api/superadmin_system_health_overview.api';
import type { SystemHealthTelemetryData } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/utils/SuperadminSystemHealthOverviewExportUtils';

interface HeaderStatusProps {
  onRefresh?: () => void;
  onRunDiagnostics?: () => Promise<{ steps: SystemHealthDiagnosticStepResult[]; completedAt: string; totalDurationMs: number }>;
  lastUpdated?: Date;
  isRefreshing?: boolean;
  autoRefreshInterval?: number;
  setAutoRefreshInterval?: (interval: number) => void;
  services?: ServiceNode[];
  remoteHealth?: Record<string, unknown> | null;
}

export default function SuperadminSystemHealthOverviewHeaderStatus({
  onRefresh, onRunDiagnostics, lastUpdated = new Date(), isRefreshing = false,
  autoRefreshInterval = 15, setAutoRefreshInterval, services = [], remoteHealth = null,
}: HeaderStatusProps) {
  const t = useTranslations('SUPERADMIN_SYSTEM_HEALTH');
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [secondsAgo, setSecondsAgo] = useState(0);

  useEffect(() => {
    setSecondsAgo(0);
    const interval = setInterval(() => setSecondsAgo((prev) => prev + 1), 1000);
    return () => clearInterval(interval);
  }, [lastUpdated]);

  const handleManualRefresh = () => {
    setSecondsAgo(0);
    onRefresh?.();
    toast.success(`Telemetry refresh requested across ${services.length} configured service(s)`, {
      id: 'superadmin:system_health:telemetry-refresh',
    });
  };

  const telemetryRaw = remoteHealth?.telemetry && typeof remoteHealth.telemetry === 'object'
    ? (remoteHealth.telemetry as Record<string, unknown>)
    : null;

  const hasServices = services.length > 0;
  const healthyCount = services.filter((s) => s.status === 'Healthy').length;
  const degradedCount = services.filter((s) => s.status === 'Degraded').length;
  const allHealthy = hasServices && degradedCount === 0 && healthyCount > 0;
  const hostLabel = typeof telemetryRaw?.hostname === 'string' && telemetryRaw.hostname
    ? `${telemetryRaw.hostname}${typeof telemetryRaw.platform === 'string' ? ` (${telemetryRaw.platform})` : ''}`
    : 'Single-Host Runtime';

  const exportTelemetry: SystemHealthTelemetryData = {
    rps: 'N/A (No APM)',
    latency: telemetryRaw && typeof telemetryRaw.dbLatencyMs === 'number' ? `${telemetryRaw.dbLatencyMs}ms (DB)` : '—',
    errorRate: services.length > 0 ? `${((degradedCount / services.length) * 100).toFixed(1)}% services degraded` : '—',
    webSockets: `${healthyCount}/${services.length} healthy`,
    uptime: services.length > 0 ? `${((healthyCount / services.length) * 100).toFixed(1)}%` : '—',
  };

  const bannerTone = !hasServices
    ? { bar: 'border-border bg-surface text-text-secondary', card: 'border-border', iconBox: 'border-border bg-surface text-text-secondary', heading: 'text-text-primary' }
    : allHealthy
      ? { bar: 'border-success bg-success-bg text-success-text', card: 'border-success', iconBox: 'border-success bg-success-bg text-success-text', heading: 'text-success-text' }
      : { bar: 'border-warning bg-warning-bg text-warning-text', card: 'border-warning', iconBox: 'border-warning bg-warning-bg text-warning-text', heading: 'text-warning-text' };

  return (
    <>
      <div className={`mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs shadow-sm ${bannerTone.bar}`}>
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="relative flex h-2.5 w-2.5">
            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${allHealthy ? 'bg-success-text' : 'bg-warning-text'}`} />
          </span>
          <span className="font-semibold">{!hasServices ? 'Checking Services…' : allHealthy ? t('COPY.SYSTEM_OPERATIONAL') : `${degradedCount} Degraded Service(s)`}</span>
          <span aria-hidden="true">•</span>
          <span className="text-text-primary">{healthyCount}/{services.length} services healthy</span>
        </div>

        <div className="flex items-center gap-3 text-text-secondary">
          <span className="text-xs font-mono">Synced: <strong className="text-text-primary">{secondsAgo}s ago</strong></span>
          <span className={`inline-flex items-center gap-1 font-medium ${allHealthy ? 'text-success-text' : 'text-warning-text'}`}>
            {allHealthy ? <ShieldCheck size={13} aria-hidden="true" /> : <AlertTriangle size={13} aria-hidden="true" />}
            <span>{degradedCount} Degraded</span>
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm mb-6 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 relative z-10">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider bg-info-bg text-info-text border border-info">
                Observability Control Plane
              </span>
              <span className="text-xs text-text-secondary font-mono">{hostLabel}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-text-primary flex items-center gap-3 tracking-tight">
              <Activity className={allHealthy ? 'text-success-text' : 'text-warning-text'} size={28} aria-hidden="true" />
              <span>{t('COPY.SYSTEM_HEALTH_TELEMETRY')}</span>
            </h1>
            <p className="text-xs sm:text-sm text-text-secondary max-w-2xl">
              Live Node.js runtime telemetry, PostgreSQL latency & connection stats, Redis TCP ping checks, and outbox queue monitoring.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {setAutoRefreshInterval && (
              <div className="flex items-center min-h-11 rounded-xl border border-border bg-input px-2.5 py-1.5 text-xs text-text-secondary">
                <Radio size={13} className="text-success-text mr-1.5" aria-hidden="true" />
                <span className="text-text-secondary mr-1 text-xs">Stream:</span>
                <select id="sup-system-health-overview-header-status-auto-refresh-interval" name="sup-system-health-overview-header-status-auto-refresh-interval"
                  value={autoRefreshInterval}
                  aria-label="Auto refresh interval"
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setAutoRefreshInterval(val);
                    toast.info(val > 0 ? `Auto-refresh set to ${val}s` : 'Auto-refresh paused', { id: 'superadmin:system_health:auto-refresh' });
                  }}
                  className="bg-transparent text-text-primary font-semibold focus:outline-none cursor-pointer"
                >
                  <option value={5} className="bg-card text-text-primary">5s (Live)</option>
                  <option value={15} className="bg-card text-text-primary">15s</option>
                  <option value={30} className="bg-card text-text-primary">30s</option>
                  <option value={0} className="bg-card text-text-primary">Paused</option>
                </select>
              </div>
            )}

            <button type="button" onClick={handleManualRefresh} disabled={isRefreshing} className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-success bg-success-bg text-success-text hover:bg-surface-hover text-xs font-semibold shadow-sm cursor-pointer disabled:opacity-50" data-testid="superadmin-system-health-refresh-telemetry-btn">
              <RefreshCw size={14} className={isRefreshing ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
              <span>{isRefreshing ? 'Refreshing...' : t('COPY.REFRESH_TELEMETRY')}</span>
            </button>

            <button type="button" onClick={() => setDiagnosticsOpen(true)} className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-info bg-info-bg text-info-text hover:bg-surface-hover text-xs font-semibold shadow-sm cursor-pointer">
              <Stethoscope size={14} className="text-info-text" aria-hidden="true" />
              <span>{t('COPY.RUN_DIAGNOSTICS')}</span>
            </button>

            <button type="button" onClick={() => setExportOpen(true)} className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-primary text-xs font-semibold shadow-sm cursor-pointer">
              <Download size={14} aria-hidden="true" />
              <span>{t('COPY.EXPORT_SNAPSHOT')}</span>
            </button>
          </div>
        </div>
      </div>

      <section className={`rounded-2xl border bg-card p-5 sm:p-6 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative overflow-hidden shadow-sm ${bannerTone.card}`} aria-labelledby="superadmin-system-health-status-title">
        <div className="flex items-center gap-4 relative z-10">
          <div className={`flex h-14 w-14 items-center justify-center rounded-2xl border shadow-inner shrink-0 ${bannerTone.iconBox}`}>
            {allHealthy ? <ShieldCheck size={28} aria-hidden="true" /> : <AlertTriangle size={28} aria-hidden="true" />}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 id="superadmin-system-health-status-title" className={`text-lg font-bold ${bannerTone.heading}`}>
                {!hasServices ? 'Loading Service Telemetry…' : allHealthy ? t('COPY.SYSTEM_OPERATIONAL') : 'System Degraded — Attention Needed'}
              </h2>
              {allHealthy && (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-success-bg border border-success text-success-text flex items-center gap-1">
                  <CheckCircle2 size={10} aria-hidden="true" />
                  Live Check
                </span>
              )}
            </div>
            <p className="text-xs text-text-secondary mt-1">
              {!hasServices
                ? 'Awaiting live telemetry probe results from the backend.'
                : allHealthy
                  ? `All ${services.length} monitored service probes are passing or idle.`
                  : `${degradedCount} of ${services.length} monitored services reported degraded status. Review the Services & Outbox sections below.`}
            </p>
          </div>
        </div>

        <div className="sm:text-right relative z-10 bg-surface p-3 sm:p-0 rounded-xl sm:bg-transparent w-full sm:w-auto">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
            Live Service Health Ratio
          </p>
          <div className={`text-3xl font-extrabold tracking-tight font-mono flex items-center sm:justify-end gap-1.5 ${bannerTone.heading}`}>
            <span>{services.length > 0 ? `${((healthyCount / services.length) * 100).toFixed(1)}%` : '—'}</span>
            <span className="text-xs font-sans font-medium">({healthyCount}/{services.length} Healthy)</span>
          </div>
        </div>
      </section>

      <SuperadminSystemHealthOverviewDiagnosticsModal isOpen={diagnosticsOpen} onClose={() => setDiagnosticsOpen(false)} onRunDiagnostics={onRunDiagnostics} />
      <SuperadminSystemHealthOverviewExportModal isOpen={exportOpen} onClose={() => setExportOpen(false)} telemetryData={exportTelemetry} services={services} snapshotTime={lastUpdated} />
    </>
  );
}
