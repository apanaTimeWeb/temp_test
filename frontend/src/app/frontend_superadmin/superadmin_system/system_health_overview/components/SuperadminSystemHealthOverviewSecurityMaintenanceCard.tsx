'use client';
/**
 * Responsibility: Render honest live PostgreSQL, backup, outbox queue, and external integration status.
 * Flow: System Health Dashboard -> SuperadminSystemHealthOverviewSecurityMaintenanceCard -> live telemetry
 */
import { ShieldCheck, Calendar, CheckCircle2, AlertTriangle } from 'lucide-react';

interface SecurityMaintenanceProps {
  remoteHealth?: Record<string, unknown> | null;
}

export function SuperadminSystemHealthOverviewSecurityMaintenanceCard({
  remoteHealth = null,
}: SecurityMaintenanceProps) {
  const telemetry = remoteHealth?.telemetry && typeof remoteHealth.telemetry === 'object'
    ? (remoteHealth.telemetry as Record<string, unknown>)
    : null;
  const runtimeControls = remoteHealth?.runtimeControls && typeof remoteHealth.runtimeControls === 'object'
    ? (remoteHealth.runtimeControls as Record<string, boolean>)
    : null;

  const dbSizeMb = typeof telemetry?.dbSizeMb === 'number' ? telemetry.dbSizeMb : null;
  const dbConnections = typeof telemetry?.dbConnections === 'number' ? telemetry.dbConnections : null;
  const completedBackups = typeof telemetry?.completedBackupsCount === 'number' ? telemetry.completedBackupsCount : null;
  const lastBackupAt = typeof telemetry?.lastBackupAt === 'string' && telemetry.lastBackupAt
    ? new Date(telemetry.lastBackupAt).toLocaleString()
    : null;
  const outboxLag = typeof remoteHealth?.outboxLagEvents === 'number' ? remoteHealth.outboxLagEvents : 0;
  const outboxDeadLetter = typeof remoteHealth?.outboxDeadLetterEvents === 'number' ? remoteHealth.outboxDeadLetterEvents : 0;
  const maintenanceFlagged = Boolean(runtimeControls?.maintenanceGate);

  return (
    <section aria-labelledby="security-maintenance-heading" className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-info-bg border border-info-border text-info-text">
                <ShieldCheck size={18} aria-hidden="true" />
              </div>
              <div>
                <h2 id="security-maintenance-heading" className="text-sm font-bold text-text-primary">
                  Security Defense & Edge Telemetry
                </h2>
                <span className="text-xs text-text-secondary">External WAF, TLS & Delivery Integrations</span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-surface border border-border text-text-secondary">
              External Providers
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="p-3 rounded-xl bg-surface border border-border">
              <span className="text-xs text-text-secondary block mb-0.5">WAF / Edge Probes</span>
              <span className="text-xs font-bold text-text-primary font-mono">Not Integrated</span>
              <span className="text-xs text-text-secondary block">Managed externally</span>
            </div>

            <div className="p-3 rounded-xl bg-surface border border-border">
              <span className="text-xs text-text-secondary block mb-0.5">SSL / TLS Certificate</span>
              <span className="text-xs font-bold text-text-primary font-mono">Managed Externally</span>
              <span className="text-xs text-text-secondary block">Verify via reverse proxy</span>
            </div>

            <div className="p-3 rounded-xl bg-surface border border-border">
              <span className="text-xs text-text-secondary block mb-0.5">Outbox Pending Events</span>
              <span className={`text-lg font-bold font-mono tabular-nums ${outboxLag >= 100 ? 'text-warning-text' : 'text-text-primary'}`}>
                {outboxLag}
              </span>
              <span className="text-xs text-text-secondary block">public.outbox_events</span>
            </div>

            <div className="p-3 rounded-xl bg-surface border border-border">
              <span className="text-xs text-text-secondary block mb-0.5">Outbox Dead-Letter</span>
              <span className={`text-lg font-bold font-mono tabular-nums ${outboxDeadLetter > 0 ? 'text-danger-text' : 'text-success-text'}`}>
                {outboxDeadLetter}
              </span>
              <span className="text-xs text-text-secondary block">Failed permanent retries</span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-border flex items-center justify-between text-xs text-text-secondary">
          <span>Email / SMS Delivery Metrics: <strong className="text-text-primary">Not Tracked Here</strong></span>
          <span className="text-text-secondary flex items-center gap-1">
            {outboxLag < 100 && outboxDeadLetter === 0
              ? <CheckCircle2 size={11} className="text-success-text" aria-hidden="true" />
              : <AlertTriangle size={11} className="text-warning-text" aria-hidden="true" />}
            <span>{outboxLag < 100 && outboxDeadLetter === 0 ? 'Queue Nominal' : 'Queue Needs Attention'}</span>
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-warning-border bg-card p-5 sm:p-6 shadow-card flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-warning-bg border border-warning-border text-warning-text">
                <Calendar size={18} aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-text-primary">
                  Scheduled Maintenance & Storage Capacity
                </h2>
                <span className="text-xs text-text-secondary">Live PostgreSQL Size & Local Backup Records</span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-surface border border-border text-text-secondary">
              No Window Scheduled
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="p-3 rounded-xl bg-surface border border-border">
              <span className="text-xs text-text-secondary block mb-0.5">PostgreSQL Disk</span>
              <span className="text-lg font-bold text-text-primary font-mono tabular-nums">
                {dbSizeMb !== null ? `${dbSizeMb} MB` : '—'}
              </span>
              <span className="text-xs text-text-secondary block">
                {dbConnections !== null ? `${dbConnections} active connections` : 'Live DB size'}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-surface border border-border">
              <span className="text-xs text-text-secondary block mb-0.5">Object Storage (S3)</span>
              <span className="text-xs font-bold text-text-primary font-mono">Not Configured</span>
              <span className="text-xs text-text-secondary block">Local server disk active</span>
            </div>

            <div className="p-3 rounded-xl bg-surface border border-border">
              <span className="text-xs text-text-secondary block mb-0.5">Completed Backup Jobs</span>
              <span className={`text-lg font-bold font-mono tabular-nums ${completedBackups && completedBackups > 0 ? 'text-success-text' : 'text-warning-text'}`}>
                {completedBackups !== null ? completedBackups : '—'}
              </span>
              <span className="text-xs text-text-secondary block truncate">
                {lastBackupAt ? `Last: ${lastBackupAt}` : 'No backups recorded yet'}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-surface border border-border">
              <span className="text-xs text-text-secondary block mb-0.5">Payment Webhook Ingress</span>
              <span className="text-xs font-bold text-text-primary font-mono">Not Integrated</span>
              <span className="text-xs text-text-secondary block">{outboxLag} outbox event(s) queued</span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-border flex items-center justify-between text-xs text-text-secondary">
          <span>Storage Mode: <strong className="text-text-primary">Local Server Disk</strong></span>
          <span className="text-text-primary">
            Maintenance Gate:{' '}
            <code className={`text-xs bg-surface px-1 py-0.5 rounded font-mono ${maintenanceFlagged ? 'text-warning-text' : 'text-success-text'}`}>
              {maintenanceFlagged ? 'Flagged (503 Policy)' : 'Open (Standby)'}
            </code>
          </span>
        </div>
      </div>
    </section>
  );
}
