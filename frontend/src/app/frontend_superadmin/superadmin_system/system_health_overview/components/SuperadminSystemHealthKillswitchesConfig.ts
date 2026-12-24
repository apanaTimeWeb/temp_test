import { Activity, Cpu, Database, Power, ShieldAlert, Webhook } from 'lucide-react';

export { type DeploymentRecord, INITIAL_DEPLOYMENTS } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthDeploymentsConfig';
export { type SystemRuntimeControls, INITIAL_FLAGS } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthRuntimeFlagsConfig';

export const KILLSWITCH_ITEMS = [
  {
    key: 'apiRateLimiter' as const,
    label: 'API Gateway Rate Limiter',
    desc: 'Policy flag for request burst throttling (persisted in PostgreSQL; not auto-enforced at runtime)',
    category: 'Edge & Network',
    icon: ShieldAlert,
    theme: {
      bg: 'bg-card',
      border: 'border-info-border hover:border-border-focus', shadow: 'shadow-card',
      glow: 'bg-info-bg', iconBg: 'bg-info-bg border-info-border text-info-text',
    },
    activeMetric: 'Policy Flag Enabled (Not Auto-Enforced)',
    disabledMetric: 'Policy Flag Paused (Not Auto-Enforced)',
  },
  {
    key: 'queueWorkers' as const,
    label: 'Worker Queue Auto-Dispatch',
    desc: 'Policy flag for async outbox & background dispatchers (controlled via server env config)',
    category: 'Compute & Queues',
    icon: Cpu,
    theme: {
      bg: 'bg-card',
      border: 'border-primary-border hover:border-border-focus', shadow: 'shadow-card',
      glow: 'bg-primary-subtle', iconBg: 'bg-primary-subtle border-primary-border text-primary-text',
    },
    activeMetric: 'Policy Flag Enabled (See Env Config)',
    disabledMetric: 'Policy Flag Paused (Telemetry Only)',
  },
  {
    key: 'dbReadReplicaRouter' as const,
    label: 'Database Read-Replica Router',
    desc: 'Policy flag for read-replica routing (single primary PostgreSQL node currently active)',
    category: 'Database & Storage',
    icon: Database,
    theme: {
      bg: 'bg-card',
      border: 'border-info-border hover:border-border-focus', shadow: 'shadow-card',
      glow: 'bg-info-bg', iconBg: 'bg-info-bg border-info-border text-info-text',
    },
    activeMetric: 'Policy Flag Enabled (Primary-Only DB)',
    disabledMetric: 'Primary-Only Routing',
  },
  {
    key: 'webhookEgress' as const,
    label: 'Outgoing Webhooks Dispatcher',
    desc: 'Policy flag for outgoing event delivery (persisted in PostgreSQL; not auto-enforced)',
    category: 'Integrations & Events',
    icon: Webhook,
    theme: {
      bg: 'bg-card',
      border: 'border-warning-border hover:border-border-focus', shadow: 'shadow-card',
      glow: 'bg-warning-bg', iconBg: 'bg-warning-bg border-warning-border text-warning-text',
    },
    activeMetric: 'Policy Flag Enabled (Telemetry Only)',
    disabledMetric: 'Policy Flag Paused (Telemetry Only)',
  },
  {
    key: 'apmDistributedTracing' as const,
    label: 'Distributed Tracing & APM',
    desc: 'Policy flag for OpenTelemetry spans & profiling (no external APM collector configured)',
    category: 'Observability',
    icon: Activity,
    theme: {
      bg: 'bg-card',
      border: 'border-success-border hover:border-border-focus', shadow: 'shadow-card',
      glow: 'bg-success-bg', iconBg: 'bg-success-bg border-success-border text-success-text',
    },
    activeMetric: 'Policy Flag Enabled (No APM Collector)',
    disabledMetric: 'Policy Flag Paused',
  },
  {
    key: 'maintenanceGate' as const,
    label: 'Emergency Maintenance Gate',
    desc: 'Policy flag for HTTP 503 maintenance lockout (persisted only; does not block live traffic yet)',
    category: 'System Reliability',
    icon: Power,
    theme: {
      bg: 'bg-card',
      border: 'border-danger-border hover:border-border-focus', shadow: 'shadow-card',
      glow: 'bg-danger-bg', iconBg: 'bg-danger-bg border-danger-border text-danger-text',
    },
    activeMetric: 'FLAGGED (503 Policy — Not Auto-Enforced)',
    disabledMetric: 'Standby (Traffic Open)',
  },
] as const;
