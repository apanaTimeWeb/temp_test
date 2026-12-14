import { Activity, Cpu, Database, Power, ShieldAlert, Webhook } from 'lucide-react';

export { type DeploymentRecord, INITIAL_DEPLOYMENTS } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthDeploymentsConfig';
export { type SystemRuntimeControls, INITIAL_FLAGS } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthRuntimeFlagsConfig';

export const KILLSWITCH_ITEMS = [
  {
    key: 'apiRateLimiter' as const,
    label: 'API Gateway Rate Limiter',
    desc: 'DDoS edge shield & request burst throttling protection',
    category: 'Edge & Network',
    icon: ShieldAlert,
    theme: {
      bg: 'bg-card',
      border: 'border-info-border hover:border-border-focus', shadow: 'shadow-card',
      glow: 'bg-info-bg', iconBg: 'bg-info-bg border-info-border text-info-text',
    },
    activeMetric: '4.2k req/s nominal',
    disabledMetric: 'Throttling Bypassed',
  },
  {
    key: 'queueWorkers' as const,
    label: 'Worker Queue Auto-Dispatch',
    desc: 'Async BullMQ tasks & multi-worker compute pool',
    category: 'Compute & Queues',
    icon: Cpu,
    theme: {
      bg: 'bg-card',
      border: 'border-primary-border hover:border-border-focus', shadow: 'shadow-card',
      glow: 'bg-primary-subtle', iconBg: 'bg-primary-subtle border-primary-border text-primary-text',
    },
    activeMetric: '12 worker pods warm',
    disabledMetric: 'Consumers Halted',
  },
  {
    key: 'dbReadReplicaRouter' as const,
    label: 'Database Read-Replica Router',
    desc: 'Dynamic query routing to secondary storage pool',
    category: 'Database & Storage',
    icon: Database,
    theme: {
      bg: 'bg-card',
      border: 'border-info-border hover:border-border-focus', shadow: 'shadow-card',
      glow: 'bg-info-bg', iconBg: 'bg-info-bg border-info-border text-info-text',
    },
    activeMetric: 'Replica lag < 1.2ms',
    disabledMetric: 'Primary-Only Routing',
  },
  {
    key: 'webhookEgress' as const,
    label: 'Outgoing Webhooks Dispatcher',
    desc: 'Event delivery & exponential retry queues',
    category: 'Integrations & Events',
    icon: Webhook,
    theme: {
      bg: 'bg-card',
      border: 'border-warning-border hover:border-border-focus', shadow: 'shadow-card',
      glow: 'bg-warning-bg', iconBg: 'bg-warning-bg border-warning-border text-warning-text',
    },
    activeMetric: '0 dropped webhooks',
    disabledMetric: 'Outbox Buffering',
  },
  {
    key: 'apmDistributedTracing' as const,
    label: 'Distributed Tracing & APM',
    desc: 'OpenTelemetry spans & query latency profiling',
    category: 'Observability',
    icon: Activity,
    theme: {
      bg: 'bg-card',
      border: 'border-success-border hover:border-border-focus', shadow: 'shadow-card',
      glow: 'bg-success-bg', iconBg: 'bg-success-bg border-success-border text-success-text',
    },
    activeMetric: '100% traces sampled',
    disabledMetric: 'Telemetry Paused',
  },
  {
    key: 'maintenanceGate' as const,
    label: 'Emergency Maintenance Gate',
    desc: 'Bypass non-admin traffic with HTTP 503 lockout',
    category: 'System Reliability',
    icon: Power,
    theme: {
      bg: 'bg-card',
      border: 'border-danger-border hover:border-border-focus', shadow: 'shadow-card',
      glow: 'bg-danger-bg', iconBg: 'bg-danger-bg border-danger-border text-danger-text',
    },
    activeMetric: 'Standby (Traffic Open)',
    disabledMetric: '503 LOCKOUT ACTIVE',
  },
] as const;
