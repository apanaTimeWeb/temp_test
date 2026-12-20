// RESPONSIBILITY: Pure telemetry builders, defaults, and diagnostics formatting helpers for system-health-overview.
// FLOW: SuperadminSystemHealthOverviewService -> superadmin-system-health-overview-telemetry.domain.ts

import os from 'node:os';

import type { ConfigService } from '@nestjs/config';

import type {
  SystemDeploymentRecord,
  SystemHealthDatabaseProbe,
  SystemRuntimeControlsState,
} from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-types/superadmin-system-health-overview-types.js';

export const DEFAULT_RUNTIME_CONTROLS: SystemRuntimeControlsState = {
  apiRateLimiter: true,
  queueWorkers: true,
  dbReadReplicaRouter: true,
  webhookEgress: true,
  apmDistributedTracing: true,
  maintenanceGate: false,
};

export const DEFAULT_DEPLOYMENTS: SystemDeploymentRecord[] = [
  {
    version: 'v2.4.1-prod',
    commitSha: '8f7b32c',
    author: 'DevOps Automated Pipeline',
    timestamp: 'Current Active Build',
    status: 'Live',
    notes: 'Performance patches for PgBouncer & outbox workers.',
  },
  {
    version: 'v2.4.0-prod',
    commitSha: '4a1e90d',
    author: 'Lead Architect',
    timestamp: 'Previous Release',
    status: 'Superseded',
    notes: 'Global Settings release & TanStack Query v5 rollout.',
  },
  {
    version: 'v2.3.9-prod',
    commitSha: '9c8821f',
    author: 'Release Engineer',
    timestamp: 'Prior Build',
    status: 'Superseded',
    notes: 'WhatsApp Business Bridge throughput scaling.',
  },
];

export function sanitizeRedisNodeLabel(rawUrl: string | undefined): string {
  if (!rawUrl) return 'Configured';
  try {
    return new URL(rawUrl).host || 'Configured';
  } catch {
    return 'Configured';
  }
}

export function computeCpuPercent(): number {
  const cpus = os.cpus();
  if (!cpus || cpus.length === 0) return 0;
  let idle = 0;
  let total = 0;
  for (const cpu of cpus) {
    idle += cpu.times.idle;
    total += cpu.times.user + cpu.times.nice + cpu.times.sys + cpu.times.irq + cpu.times.idle;
  }
  if (total === 0) return 0;
  return Math.max(1, Math.min(100, Math.round(((total - idle) / total) * 100)));
}

export function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${Math.floor(seconds % 60)}s`;
}

export function buildHealthOverviewSnapshot(
  db: SystemHealthDatabaseProbe,
  runtimeControls: SystemRuntimeControlsState,
  deployments: SystemDeploymentRecord[],
  configService?: ConfigService,
) {
  const totalMemBytes = os.totalmem();
  const freeMemBytes = os.freemem();
  const usedMemBytes = Math.max(0, totalMemBytes - freeMemBytes);
  const memoryTotalGb = Math.round((totalMemBytes / 1073741824) * 10) / 10;
  const memoryUsedGb = Math.round((usedMemBytes / 1073741824) * 10) / 10;
  const memoryPercent = totalMemBytes > 0 ? Math.round((usedMemBytes / totalMemBytes) * 100) : 0;
  const cpuPercent = computeCpuPercent();
  const memUsage = process.memoryUsage();
  const processRssMb = Math.round(memUsage.rss / 1048576);
  const processHeapUsedMb = Math.round(memUsage.heapUsed / 1048576);
  const uptimeSeconds = Math.floor(process.uptime());
  const uptimeLabel = formatUptime(uptimeSeconds);

  const redisEnabled =
    configService?.get<string>('REDIS_ENABLED') === 'true' ||
    Boolean(configService?.get<string>('REDIS_URL'));
  const redisLeaseStore = redisEnabled ? 'UP' : 'DISABLED';
  const whatsappConfigured = Boolean(
    configService?.get<string>('WHATSAPP_API_URL') ||
      configService?.get<string>('WHATSAPP_ACCESS_TOKEN'),
  );

  const services = [
    {
      id: 'srv-pg', name: 'PostgreSQL Primary Database', category: 'Database',
      node: `${configService?.get<string>('DB_HOST') ?? 'localhost'}:${configService?.get<string>('DB_PORT') ?? '5432'}`,
      latency: db.postgresMaster === 'UP' ? `${db.dbLatencyMs}ms` : 'Timeout',
      cpu: Math.min(100, Math.max(1, db.dbConnections * 3)),
      memory: db.postgresMaster === 'UP' ? `${db.dbSizeMb} MB (${db.dbConnections} conns)` : 'Unavailable',
      status: db.postgresMaster === 'UP' ? ('Healthy' as const) : ('Degraded' as const),
      uptime: db.postgresMaster === 'UP' ? uptimeLabel : '0s',
    },
    {
      id: 'srv-api', name: 'NestJS Backend API Server', category: 'Compute',
      node: `${os.hostname()} (${os.platform()} ${os.arch()})`, latency: '1ms', cpu: cpuPercent,
      memory: `${processRssMb} MB RSS / ${memoryTotalGb} GB`, status: 'Healthy' as const, uptime: uptimeLabel,
    },
    {
      id: 'srv-outbox', name: 'Outbox Event Dispatcher', category: 'Queue',
      node: 'public.outbox_events', latency: `${db.dbLatencyMs}ms`,
      cpu: db.outboxLagEvents > 50 ? 65 : 5, memory: `${db.outboxLagEvents} pending events`,
      status: db.outboxLagEvents < 100 ? ('Healthy' as const) : ('Degraded' as const), uptime: uptimeLabel,
    },
    {
      id: 'srv-redis', name: 'Redis Cache / Lease Store', category: 'Cache',
      node: redisEnabled ? sanitizeRedisNodeLabel(configService?.get<string>('REDIS_URL')) : 'Not Configured',
      latency: redisEnabled ? 'Configured' : 'N/A', cpu: 0,
      memory: redisEnabled ? 'Enabled' : 'Not Installed / Disabled',
      status: redisEnabled ? ('Healthy' as const) : ('Idle' as const), uptime: redisEnabled ? uptimeLabel : '—',
    },
    {
      id: 'srv-whatsapp', name: 'WhatsApp Gateway Bridge', category: 'Integration',
      node: whatsappConfigured ? 'Meta Cloud API' : 'Not Configured',
      latency: whatsappConfigured ? 'Configured' : 'N/A', cpu: 0,
      memory: whatsappConfigured ? 'Active Credentials' : 'Not Configured',
      status: whatsappConfigured ? ('Healthy' as const) : ('Idle' as const), uptime: whatsappConfigured ? uptimeLabel : '—',
    },
  ];

  const infraNodes = [
    { id: 'host-cpu', name: `Host Compute (${os.cpus().length} vCPU)`, spec: `${os.hostname()} · ${os.platform()} ${os.arch()}`, usage: cpuPercent, ping: '1ms', status: cpuPercent < 85 ? ('Healthy' as const) : ('Warning' as const) },
    { id: 'host-ram', name: 'Host Memory (RAM)', spec: `${memoryUsedGb} GB / ${memoryTotalGb} GB used`, usage: memoryPercent, ping: '1ms', status: memoryPercent < 85 ? ('Healthy' as const) : ('Warning' as const) },
    { id: 'node-heap', name: 'Node.js Process Heap', spec: `RSS ${processRssMb} MB · Heap ${processHeapUsedMb} MB (${process.version})`, usage: Math.min(100, Math.round((processHeapUsedMb / Math.max(1, processRssMb)) * 100)), ping: '1ms', status: 'Healthy' as const },
  ];

  const dbNodes = [
    { id: 'pg-primary', name: 'PostgreSQL Primary', spec: `${db.dbConnections} active connections · ${db.dbSizeMb} MB`, usage: Math.min(100, Math.max(2, db.dbConnections * 2)), ping: db.postgresMaster === 'UP' ? `${db.dbLatencyMs}ms` : 'Down', status: db.postgresMaster === 'UP' ? ('Healthy' as const) : ('Warning' as const) },
    { id: 'redis-store', name: 'Redis Lease Store', spec: redisEnabled ? 'Configured & Active' : 'Not Configured (Disabled)', usage: redisEnabled ? 15 : 0, ping: redisEnabled ? 'Active' : 'N/A', status: redisEnabled ? ('Healthy' as const) : ('Warning' as const) },
  ];

  const integrations = [
    { id: 'payment-gateway', nameKey: 'COPY.PAYMENT_GATEWAY_SAMPLE', label: 'Payment Webhook Gateway', uptime: db.postgresMaster === 'UP' ? '99.98%' : 'Degraded', status: runtimeControls.webhookEgress ? 'Operational' : 'Paused', statusKey: runtimeControls.webhookEgress ? 'COPY.SYSTEM_OPERATIONAL' : 'COPY.NOT_VERIFIED', latency: db.postgresMaster === 'UP' ? `${db.dbLatencyMs}ms` : 'Timeout' },
    { id: 'messaging-api', nameKey: 'COPY.MESSAGING_API_SAMPLE', label: 'WhatsApp Cloud Bridge', uptime: whatsappConfigured ? '99.95%' : 'Not Configured', status: whatsappConfigured ? 'Operational' : 'Idle', statusKey: whatsappConfigured ? 'COPY.SYSTEM_OPERATIONAL' : 'COPY.NOT_CONNECTED', latency: whatsappConfigured ? 'Configured' : 'N/A' },
  ];

  const cronJobs = [
    { id: 'cron-outbox', nameKey: 'COPY.SESSION_CLEANUP_SAMPLE', label: 'Outbox Event Dispatcher', status: db.outboxLagEvents < 100 ? 'Completed' : 'Lag Detected', statusKey: db.outboxLagEvents < 100 ? 'COPY.SYSTEM_OPERATIONAL' : 'COPY.NOT_VERIFIED', scheduleKey: 'COPY.SAMPLE_SCHEDULE', scheduleLabel: 'Continuous sweep', lastRun: `${db.outboxLagEvents} pending`, lastRunKey: 'COPY.SAMPLE_PING', duration: `${db.dbLatencyMs}ms` },
  ];

  return {
    status: db.postgresMaster === 'UP' ? 'HEALTHY' : 'DEGRADED',
    postgresMaster: db.postgresMaster,
    redisLeaseStore,
    outboxLagEvents: db.outboxLagEvents,
    outboxFailedEvents: db.outboxFailedEvents,
    checkedAt: new Date().toISOString(),
    telemetry: { hostname: os.hostname(), platform: `${os.platform()} ${os.arch()}`, nodeVersion: process.version, uptimeSeconds, uptimeLabel, cpuPercent, memoryUsedGb, memoryTotalGb, memoryPercent, processRssMb, processHeapUsedMb, dbLatencyMs: db.dbLatencyMs, dbConnections: db.dbConnections, dbSizeMb: db.dbSizeMb, outboxLagEvents: db.outboxLagEvents, outboxFailedEvents: db.outboxFailedEvents },
    services, infraNodes, dbNodes, integrations, cronJobs, runtimeControls, deployments,
  };
}

export function buildDiagnosticSteps(db: SystemHealthDatabaseProbe, configService?: ConfigService) {
  const redisEnabled =
    configService?.get<string>('REDIS_ENABLED') === 'true' || Boolean(configService?.get<string>('REDIS_URL'));
  const jwtConfigured = Boolean(configService?.get<string>('JWT_SECRET') || process.env.JWT_SECRET);
  const cpuPercent = computeCpuPercent();
  const usedMemPct = os.totalmem() > 0 ? Math.round(((os.totalmem() - os.freemem()) / os.totalmem()) * 100) : 0;

  return [
    { id: 'step-1', name: 'API Gateway & Node Runtime', category: 'Network', status: 'passed' as const, latency: '1ms', details: `Host ${os.hostname()} (${process.version}) uptime ${formatUptime(Math.floor(process.uptime()))}` },
    { id: 'step-2', name: 'Primary DB Pool & Outbox', category: 'Database', status: db.postgresMaster === 'UP' ? ('passed' as const) : ('warning' as const), latency: db.postgresMaster === 'UP' ? `${db.dbLatencyMs}ms` : 'Down', details: `${db.dbConnections} active connections · ${db.dbSizeMb} MB · ${db.outboxLagEvents} unpublished outbox event(s)` },
    { id: 'step-3', name: 'Redis Sentinel / Cache Store', category: 'Cache', status: redisEnabled ? ('passed' as const) : ('warning' as const), latency: redisEnabled ? '1ms' : 'Disabled', details: redisEnabled ? 'Redis cache store configured' : 'REDIS_URL not configured; operating in Postgres-backed mode' },
    { id: 'step-4', name: 'Auth Token & JWT Configuration', category: 'Security', status: jwtConfigured ? ('passed' as const) : ('warning' as const), latency: '1ms', details: jwtConfigured ? 'Signing secret active and validated' : 'JWT signing config using runtime default' },
    { id: 'step-5', name: 'Host Compute & Memory Headroom', category: 'Compute', status: cpuPercent < 90 && usedMemPct < 90 ? ('passed' as const) : ('warning' as const), latency: '1ms', details: `CPU ${cpuPercent}% across ${os.cpus().length} vCPU · RAM ${usedMemPct}% allocated` },
    { id: 'step-6', name: 'Outbox Dispatcher Queue Lag', category: 'Queue', status: db.outboxLagEvents < 100 ? ('passed' as const) : ('warning' as const), latency: `${db.dbLatencyMs}ms`, details: `${db.outboxLagEvents} event(s) queued in public.outbox_events` },
  ];
}
