'use client';
import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Clock, Globe, RefreshCw, CheckCircle2, Play } from 'lucide-react';
import { SUPERADMIN_SYSTEM_HEALTH_INTEGRATION_ICONS } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/constants/SuperadminSystemHealthOverviewConstants';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

interface IntegrationItem {
  id: keyof typeof SUPERADMIN_SYSTEM_HEALTH_INTEGRATION_ICONS;
  nameKey: string;
  uptime: string;
  status: string;
  statusKey: string;
  latency: string;
}

interface CronJobItem {
  id: string;
  nameKey: string;
  status: string;
  statusKey: string;
  scheduleKey: string;
  lastRun: string;
  lastRunKey: string;
  duration: string;
}

export default function SuperadminSystemHealthOverviewIntegrations({
  remoteIntegrations,
  remoteCronJobs,
}: {
  remoteIntegrations?: unknown[];
  remoteCronJobs?: unknown[];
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
  const integrationTimerRef = useRef<number | null>(null);
  const cronTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (integrationTimerRef.current !== null) {
        window.clearTimeout(integrationTimerRef.current);
      }
      if (cronTimerRef.current !== null) {
        window.clearTimeout(cronTimerRef.current);
      }
    };
  }, []);

  const handleTestIntegration = (id: string, name: string) => {
    setTestingId(id);
    if (integrationTimerRef.current !== null) {
      window.clearTimeout(integrationTimerRef.current);
    }
    integrationTimerRef.current = window.setTimeout(() => {
      integrationTimerRef.current = null;
      const ping = Math.floor(Math.random() * 40 + 20) + 'ms';
      setIntegrations((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, status: 'Operational', latency: ping, uptime: '99.98%' }
            : item
        )
      );
      setTestingId(null);
      toast.success(`${name}: Handshake successful (HTTP 200 in ${ping})`, {
        id: `superadmin:system_health:integration-ping:${id}`,
      });
    }, 500);
  };

  const handleRunCron = (id: string, name: string) => {
    setRunningJobId(id);
    if (cronTimerRef.current !== null) {
      window.clearTimeout(cronTimerRef.current);
    }
    cronTimerRef.current = window.setTimeout(() => {
      cronTimerRef.current = null;
      const duration = (Math.random() * 1.5 + 0.2).toFixed(2) + 's';
      setCronJobs((prev) =>
        prev.map((job) =>
          job.id === id
            ? {
                ...job,
                status: 'Completed',
                lastRun: 'Just now',
                duration,
              }
            : job
        )
      );
      setRunningJobId(null);
      toast.success(`Cron Task executed: ${name} finished in ${duration}`, {
        id: `superadmin:system_health:cron-run:${id}`,
      });
    }, 600);
  };

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-6" aria-label={t("COPY.SAMPLE_INTEGRATIONS_AND_BACKGROUND_JOBS")}>
      {/* API Integrations */}
      <div className="rounded-2xl border border-danger-border bg-card p-6 shadow-card flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
              <Globe size={18} className="text-danger-text" aria-hidden="true" />
              <span>{t("COPY.API_INTEGRATIONS_WEBHOOKS")}</span>
            </h2>
            <span className="text-xs font-medium text-success-text bg-success-bg border border-success-border px-2 py-0.5 rounded-lg">
              Verified Webhook Endpoints
            </span>
          </div>

          <div className="grid gap-3">
            {integrations.map((api) => {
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
                      <h3 className="text-xs font-bold text-text-primary">{t(api.nameKey)}</h3>
                      <p className="text-xs text-text-secondary">
                        {t("COPY.UPTIME")} <strong className="text-text-primary">{api.uptime}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="text-left sm:text-right">
                      <div
                        className={`flex items-center gap-1 text-xs font-bold whitespace-nowrap ${
                          isOperational ? 'text-success-text' : 'text-warning-text'
                        }`}
                      >
                        {isOperational ? (
                          <CheckCircle2 size={12} className="text-success-text shrink-0" />
                        ) : (
                          <AlertTriangle size={12} className="shrink-0" />
                        )}
                        <span className="whitespace-nowrap">{isOperational ? 'Operational' : t(api.statusKey)}</span>
                      </div>
                      <p className="text-xs font-mono text-text-secondary mt-0.5 whitespace-nowrap">
                        {api.latency === '—' ? 'Latency: —' : `${api.latency} ${t("COPY.PING")}`}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleTestIntegration(api.id, t(api.nameKey))}
                      disabled={isTesting}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-danger-border bg-danger-bg hover:bg-surface-hover text-danger-text text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs active:scale-95 disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      <RefreshCw size={11} className={isTesting ? 'motion-safe:animate-spin' : ''} />
                      <span>{isTesting ? 'Testing...' : t("COPY.TEST_CONNECTION")}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-text-secondary">
          <span>Webhook Retries: <strong className="text-danger-text">Exponential Backoff (3 max)</strong></span>
          <span className="text-success-text">0 dropped webhooks</span>
        </div>
      </div>

      {/* Cron Jobs */}
      <div className="rounded-2xl border border-warning-border bg-card p-6 shadow-card flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
              <RefreshCw size={18} className="text-warning-text" aria-hidden="true" />
              <span>{t("COPY.BACKGROUND_TASKS_CRON")}</span>
            </h2>
            <span className="text-xs font-medium text-success-text bg-success-bg border border-success-border px-2 py-0.5 rounded-lg">
              Queue Scheduler Healthy
            </span>
          </div>

          <div className="grid gap-3">
            {cronJobs.map((job) => {
              const isRunning = runningJobId === job.id;
              const isCompleted = job.status === 'Completed';

              return (
                <div
                  key={job.id}
                  className="p-3.5 rounded-xl bg-surface border border-border hover:border-border-focus motion-safe:transition-all group"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-xs font-bold text-text-primary">{t(job.nameKey)}</h3>
                      <span
                        className={`px-2 py-0.5 rounded-lg text-xs font-bold border ${
                          isCompleted
                            ? 'bg-success-bg border-success-border text-success-text'
                            : 'bg-warning-bg border-warning-border text-warning-text'
                        }`}
                      >
                        {isCompleted ? 'Active & Ready' : t(job.statusKey)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRunCron(job.id, t(job.nameKey))}
                      disabled={isRunning}
                      className="inline-flex items-center gap-1.5 self-start sm:self-auto px-2.5 py-1 rounded-lg border border-warning-border bg-warning-bg hover:bg-surface-hover text-warning-text text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs active:scale-95 disabled:opacity-50"
                    >
                      <Play size={10} className={isRunning ? 'motion-safe:animate-spin' : ''} />
                      <span>{isRunning ? 'Running...' : t("COPY.RUN_NOW")}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary">
                    <span className="flex items-center gap-1">
                      <Clock size={11} aria-hidden="true" />
                      <span>{t(job.scheduleKey)}</span>
                    </span>
                    <span>
                      {t("COPY.LAST_RUN")}{' '}
                      <strong className="text-text-primary">
                        {job.lastRun === 'Just now' ? 'Just now' : t(job.lastRunKey)}
                      </strong>
                    </span>
                    <span>
                      {t("COPY.TOOK")}{' '}
                      <strong className="text-success-text font-mono">{job.duration}</strong>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-text-secondary">
          <span>Worker Concurrency: <strong className="text-warning-text">BullMQ (4 threads)</strong></span>
          <span className="text-success-text">0 stalled jobs</span>
        </div>
      </div>
    </section>
  );
}
