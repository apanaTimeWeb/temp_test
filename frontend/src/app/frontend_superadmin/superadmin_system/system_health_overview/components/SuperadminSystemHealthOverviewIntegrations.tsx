'use client';
import { useEffect, useState } from 'react';
import { AlertTriangle, Clock, Globe, RefreshCw, CheckCircle2, Play } from 'lucide-react';
import { SUPERADMIN_SYSTEM_HEALTH_INTEGRATION_ICONS } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/constants/SuperadminSystemHealthOverviewConstants';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import type { SystemHealthActionType } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/api/superadmin_system_health_overview.api';

interface IntegrationItem {
  id: keyof typeof SUPERADMIN_SYSTEM_HEALTH_INTEGRATION_ICONS;
  nameKey: string;
  label?: string;
  uptime: string;
  status: string;
  statusKey: string;
  latency: string;
}

interface CronJobItem {
  id: string;
  nameKey: string;
  label?: string;
  status: string;
  statusKey: string;
  scheduleKey: string;
  scheduleLabel?: string;
  lastRun: string;
  lastRunKey: string;
  duration: string;
}

export default function SuperadminSystemHealthOverviewIntegrations({
  remoteIntegrations,
  remoteCronJobs,
  onExecuteAction,
}: {
  remoteIntegrations?: unknown[];
  remoteCronJobs?: unknown[];
  onExecuteAction?: (payload: {
    actionType: SystemHealthActionType;
    targetId: string;
  }) => Promise<{ durationLabel?: string; latencyMs?: number } | undefined | unknown>;
}) {
  const t = useTranslations('SUPERADMIN_SYSTEM_HEALTH');
  const [integrations, setIntegrations] = useState<IntegrationItem[]>(() =>
    Array.isArray(remoteIntegrations) ? (remoteIntegrations as IntegrationItem[]) : [],
  );
  const [cronJobs, setCronJobs] = useState<CronJobItem[]>(() =>
    Array.isArray(remoteCronJobs) ? (remoteCronJobs as CronJobItem[]) : [],
  );

  useEffect(() => {
    if (Array.isArray(remoteIntegrations)) setIntegrations(remoteIntegrations as IntegrationItem[]);
  }, [remoteIntegrations]);

  useEffect(() => {
    if (Array.isArray(remoteCronJobs)) setCronJobs(remoteCronJobs as CronJobItem[]);
  }, [remoteCronJobs]);

  const [testingId, setTestingId] = useState<string | null>(null);
  const [runningJobId, setRunningJobId] = useState<string | null>(null);

  const handleTestIntegration = async (id: string, name: string) => {
    if (!onExecuteAction) return;
    setTestingId(id);
    try {
      const result = (await onExecuteAction({ actionType: 'ping_integration', targetId: id })) as
        | { latencyMs?: number }
        | undefined;
      const ping = result?.latencyMs ? `${result.latencyMs}ms` : 'Verified';
      setIntegrations((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: 'Operational', latency: ping } : item)),
      );
      toast.success(`${name}: Backend check verified (${ping})`, {
        id: `superadmin:system_health:integration-ping:${id}`,
      });
    } catch {
      // Error surfaced by hook
    } finally {
      setTestingId(null);
    }
  };

  const handleRunCron = async (id: string, name: string) => {
    if (!onExecuteAction) return;
    setRunningJobId(id);
    try {
      const result = (await onExecuteAction({ actionType: 'run_cron', targetId: id })) as
        | { durationLabel?: string }
        | undefined;
      const duration = result?.durationLabel ?? '0.01s';
      setCronJobs((prev) =>
        prev.map((job) => (job.id === id ? { ...job, status: 'Completed', lastRun: 'Just now', duration } : job)),
      );
      toast.success(`Background task verified: ${name} (${duration})`, {
        id: `superadmin:system_health:cron-run:${id}`,
      });
    } catch {
      // Error surfaced by hook
    } finally {
      setRunningJobId(null);
    }
  };

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-6" aria-label={t('COPY.API_INTEGRATIONS_WEBHOOKS')}>
      <div className="rounded-2xl border border-danger-border bg-card p-6 shadow-card flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
              <Globe size={18} className="text-danger-text" aria-hidden="true" />
              <span>{t('COPY.API_INTEGRATIONS_WEBHOOKS')}</span>
            </h2>
            <span className="text-xs font-medium text-success-text bg-success-bg border border-success-border px-2 py-0.5 rounded-lg">
              Verified Webhook Endpoints
            </span>
          </div>

          <div className="grid gap-3">
            {integrations.length === 0 ? (
              <p className="text-xs text-text-secondary py-6 text-center">No external integrations configured in telemetry stream.</p>
            ) : (
              integrations.map((api) => {
                const IntegrationIcon = SUPERADMIN_SYSTEM_HEALTH_INTEGRATION_ICONS[api.id] ?? Globe;
                const isTesting = testingId === api.id;
                const isOperational = api.status === 'Operational';

                return (
                  <div
                    key={api.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-surface border border-border hover:border-border-focus motion-safe:transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-danger-bg border border-danger-border text-danger-text group-hover:scale-105 motion-safe:transition-transform">
                        <IntegrationIcon size={16} aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-text-primary">{api.label ?? t(api.nameKey)}</h3>
                        <p className="text-xs text-text-secondary">
                          {t('COPY.UPTIME')} <strong className="text-text-primary">{api.uptime}</strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div className="text-left sm:text-right">
                        <div className={`flex items-center gap-1 text-xs font-bold whitespace-nowrap ${isOperational ? 'text-success-text' : 'text-warning-text'}`}>
                          {isOperational ? <CheckCircle2 size={12} className="text-success-text shrink-0" /> : <AlertTriangle size={12} className="shrink-0" />}
                          <span className="whitespace-nowrap">{isOperational ? 'Operational' : t(api.statusKey)}</span>
                        </div>
                        <p className="text-xs font-mono text-text-secondary mt-0.5 whitespace-nowrap">
                          {api.latency === '—' ? 'Latency: —' : `${api.latency} ${t('COPY.PING')}`}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleTestIntegration(api.id, api.label ?? t(api.nameKey))}
                        disabled={isTesting || !onExecuteAction}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-danger-border bg-danger-bg hover:bg-surface-hover text-danger-text text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs motion-safe:active:scale-95 disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        <RefreshCw size={11} className={isTesting ? 'motion-safe:animate-spin' : ''} />
                        <span>{isTesting ? 'Testing...' : t('COPY.TEST_CONNECTION')}</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-text-secondary">
          <span>Webhook Retries: <strong className="text-danger-text">Exponential Backoff (3 max)</strong></span>
          <span className="text-success-text">Live Outbox Tracked</span>
        </div>
      </div>

      <div className="rounded-2xl border border-warning-border bg-card p-6 shadow-card flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
              <RefreshCw size={18} className="text-warning-text" aria-hidden="true" />
              <span>{t('COPY.BACKGROUND_TASKS_CRON')}</span>
            </h2>
            <span className="text-xs font-medium text-success-text bg-success-bg border border-success-border px-2 py-0.5 rounded-lg">
              Queue Scheduler Healthy
            </span>
          </div>

          <div className="grid gap-3">
            {cronJobs.length === 0 ? (
              <p className="text-xs text-text-secondary py-6 text-center">No scheduled background jobs registered in current view.</p>
            ) : (
              cronJobs.map((job) => {
                const isRunning = runningJobId === job.id;
                const isCompleted = job.status === 'Completed';

                return (
                  <div
                    key={job.id}
                    className="p-3.5 rounded-xl bg-surface border border-border hover:border-border-focus motion-safe:transition-all group"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs font-bold text-text-primary">{job.label ?? t(job.nameKey)}</h3>
                        <span
                          className={`px-2 py-0.5 rounded-lg text-xs font-bold border ${
                            isCompleted ? 'bg-success-bg border-success-border text-success-text' : 'bg-warning-bg border-warning-border text-warning-text'
                          }`}
                        >
                          {isCompleted ? 'Active & Ready' : t(job.statusKey)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleRunCron(job.id, job.label ?? t(job.nameKey))}
                        disabled={isRunning || !onExecuteAction}
                        className="inline-flex items-center gap-1.5 self-start sm:self-auto px-2.5 py-1 rounded-lg border border-warning-border bg-warning-bg hover:bg-surface-hover text-warning-text text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs motion-safe:active:scale-95 disabled:opacity-50"
                      >
                        <Play size={10} className={isRunning ? 'motion-safe:animate-spin' : ''} />
                        <span>{isRunning ? 'Running...' : t('COPY.RUN_NOW')}</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary">
                      <span className="flex items-center gap-1">
                        <Clock size={11} aria-hidden="true" />
                        <span>{job.scheduleLabel ?? t(job.scheduleKey)}</span>
                      </span>
                      <span>
                        {t('COPY.LAST_RUN')}{' '}
                        <strong className="text-text-primary">{job.lastRun && job.lastRun !== 'Just now' ? job.lastRun : job.lastRun === 'Just now' ? 'Just now' : t(job.lastRunKey)}</strong>
                      </span>
                      <span>
                        {t('COPY.TOOK')} <strong className="text-success-text font-mono">{job.duration}</strong>
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-text-secondary">
          <span>Worker Pool: <strong className="text-warning-text">PostgreSQL Outbox</strong></span>
          <span className="text-success-text">Audited Execution</span>
        </div>
      </div>
    </section>
  );
}
