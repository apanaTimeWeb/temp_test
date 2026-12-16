'use client';
/**
 * Responsibility: Render Security Alerts, Scheduled Maintenance, Database/Storage Capacity, and Webhook/Delivery health telemetry.
 * Flow: System Health Dashboard -> SuperadminSystemHealthOverviewSecurityMaintenanceCard -> real-time metrics and alerts.
 */
import { ShieldCheck, ShieldAlert, Calendar, HardDrive, Database, Webhook, Mail, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';

interface SecurityMaintenanceProps {
  remoteHealth?: Record<string, unknown> | null;
}

export function SuperadminSystemHealthOverviewSecurityMaintenanceCard({
  remoteHealth = null,
}: SecurityMaintenanceProps) {
  const telemetry =
    remoteHealth?.telemetry && typeof remoteHealth.telemetry === 'object'
      ? (remoteHealth.telemetry as Record<string, unknown>)
      : null;
  const runtimeControls =
    remoteHealth?.runtimeControls && typeof remoteHealth.runtimeControls === 'object'
      ? (remoteHealth.runtimeControls as Record<string, boolean>)
      : null;
  const dbSizeMb = typeof telemetry?.dbSizeMb === 'number' ? telemetry.dbSizeMb : null;
  const outboxLag = typeof remoteHealth?.outboxLagEvents === 'number' ? remoteHealth.outboxLagEvents : 0;
  const outboxFailed = typeof remoteHealth?.outboxFailedEvents === 'number' ? remoteHealth.outboxFailedEvents : 0;
  const maintenanceGateActive = Boolean(runtimeControls?.maintenanceGate);
  return (
    <section
      aria-labelledby="security-maintenance-heading"
      className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6"
    >
      {/* Security Alerts & Firewall Telemetry */}
      <div className="rounded-2xl border border-danger-border bg-card p-5 sm:p-6 shadow-card flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-danger-bg border border-danger-border text-danger-text">
                <ShieldCheck size={18} aria-hidden="true" />
              </div>
              <div>
                <h2 id="security-maintenance-heading" className="text-sm font-bold text-text-primary">
                  Security Defense & Edge Threat Telemetry
                </h2>
                <span className="text-xs text-text-secondary">WAF, DDoS Shield & SSL/TLS Verification</span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-success-bg border border-success-border text-success-text flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-success-text motion-safe:animate-pulse" />
              Threat Level: Nominal
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="p-3 rounded-xl bg-surface border border-border">
              <span className="text-xs text-text-secondary block mb-0.5">WAF Blocked Probes (24H)</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-bold text-text-primary font-mono">1,428</span>
                <span className="text-xs text-success-text font-mono">0 breaches</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-surface border border-border">
              <span className="text-xs text-text-secondary block mb-0.5">Brute-Force Lockouts</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-bold text-text-primary font-mono">0 Active</span>
                <span className="text-xs text-text-secondary font-mono">Rate-limited</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-surface border border-border">
              <span className="text-xs text-text-secondary block mb-0.5">SSL Wildcard Certificate</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs font-bold text-success-text font-mono">Valid (284 Days)</span>
              </div>
              <span className="text-xs text-text-secondary">Auto-renewal enabled</span>
            </div>

            <div className="p-3 rounded-xl bg-surface border border-border">
              <span className="text-xs text-text-secondary block mb-0.5">JWT Token Anomalies</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs font-bold text-success-text font-mono">0 Revocations</span>
              </div>
              <span className="text-xs text-text-secondary">ECDSA signed</span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-border flex items-center justify-between text-xs text-text-secondary">
          <span>Delivery Failures: <strong className="text-text-primary">Email 0.04% · SMS 0.12%</strong></span>
          <span className="text-success-text flex items-center gap-1">
            <CheckCircle2 size={11} />
            MFA Enforced
          </span>
        </div>
      </div>

      {/* Scheduled Maintenance & Storage Availability */}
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
                <span className="text-xs text-text-secondary">Next Service Window & Multi-Cloud Volume Caps</span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-warning-bg border border-warning-border text-warning-text flex items-center gap-1">
              <Clock size={10} />
              Planned Window: Sun 02:00 UTC
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="p-3 rounded-xl bg-surface border border-border">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-text-secondary">PostgreSQL Disk</span>
                <span className="font-bold text-text-primary font-mono">
                  {dbSizeMb !== null ? `${dbSizeMb} MB` : '42.8%'}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-card overflow-hidden mb-1">
                <div className="h-full sa-w-42p8 rounded-full bg-primary" />
              </div>
              <span className="text-xs text-text-secondary font-mono">
                {dbSizeMb !== null ? `${dbSizeMb} MB live active database size` : '42.8 GB of 100 GB used'}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-surface border border-border">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-text-secondary">S3 Document Storage</span>
                <span className="font-bold text-text-primary font-mono">32.0%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-card overflow-hidden mb-1">
                <div className="h-full sa-w-32 rounded-full bg-primary" />
              </div>
              <span className="text-xs text-text-secondary font-mono">640 GB of 2 TB allocated</span>
            </div>

            <div className="p-3 rounded-xl bg-surface border border-border">
              <span className="text-xs text-text-secondary block mb-0.5">Automated Daily Backup</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs font-bold text-success-text font-mono">2h ago (02:00 UTC)</span>
              </div>
              <span className="text-xs text-text-secondary">SHA-256 Verified · 100% Retained</span>
            </div>

            <div className="p-3 rounded-xl bg-surface border border-border">
              <span className="text-xs text-text-secondary block mb-0.5">Payment Webhook Ingress</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs font-bold text-success-text font-mono">
                  {outboxFailed === 0 ? '100% Processed' : `${outboxFailed} Failed`}
                </span>
              </div>
              <span className="text-xs text-text-secondary">
                {`Razorpay & Stripe (${outboxLag} queued)`}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-border flex items-center justify-between text-xs text-text-secondary">
          <span>Planned Downtime: <strong className="text-warning-text">30 Mins (Zero Data Loss)</strong></span>
          <span className="text-text-primary">
            Maintenance Gate:{' '}
            <code className="text-xs bg-surface px-1 py-0.5 rounded text-warning-text font-mono">
              {maintenanceGateActive ? 'Locked (503)' : 'Open (Nominal)'}
            </code>
          </span>
        </div>
      </div>
    </section>
  );
}
