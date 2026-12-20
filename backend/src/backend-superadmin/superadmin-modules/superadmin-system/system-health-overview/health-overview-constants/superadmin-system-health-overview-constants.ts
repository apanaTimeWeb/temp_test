// RESPONSIBILITY: Route prefix, permission codes, runtime control allowlist, and Rule 50 event names for system-health-overview.
// FLOW: Controller | Service | Repository | Domain -> superadmin-system-health-overview-constants.ts

export const SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_MODULE = 'superadmin-system-health-overview' as const;
export const SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_ROUTE_PREFIX = 'superadmin/system/health-overview' as const;

export const SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_PERMISSIONS = {
  VIEW: 'superadmin.system.health.view',
} as const;

export const SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_EVENTS = {
  DIAGNOSTICS_EXECUTED: 'SYSTEM.HEALTH.DIAGNOSTICS_EXECUTED',
  ACTION_EXECUTED: 'SYSTEM.HEALTH.ACTION_EXECUTED',
} as const;

export const ALLOWED_RUNTIME_CONTROL_KEYS = [
  'apiRateLimiter',
  'queueWorkers',
  'dbReadReplicaRouter',
  'webhookEgress',
  'apmDistributedTracing',
  'maintenanceGate',
] as const;

export type AllowedRuntimeControlKey = (typeof ALLOWED_RUNTIME_CONTROL_KEYS)[number];
