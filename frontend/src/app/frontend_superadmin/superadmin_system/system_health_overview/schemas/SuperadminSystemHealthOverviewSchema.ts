// RESPONSIBILITY: Zod runtime schemas for system_health_overview API contracts.
// FLOW: superadmin_system_health_overview.api.ts -> SuperadminSystemHealthOverviewSchema

import { z } from 'zod';

export const SystemHealthActionTypeSchema = z.enum([
  'optimize_compute',
  'optimize_db',
  'ping_integration',
  'run_cron',
  'restart_service',
  'toggle_flag',
  'rollback_release',
]);

export const SystemHealthDiagnosticStepSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string(),
  status: z.enum(['passed', 'warning']),
  latency: z.string(),
  details: z.string(),
});

export const SystemHealthDiagnosticsResponseSchema = z.object({
  steps: z.array(SystemHealthDiagnosticStepSchema),
  completedAt: z.string(),
  totalDurationMs: z.number(),
});

export const SystemHealthActionRequestSchema = z.object({
  actionType: SystemHealthActionTypeSchema,
  targetId: z.string().trim().min(1).max(120),
  enabled: z.boolean().optional(),
});

export const SystemHealthActionResponseSchema = z.object({
  actionType: z.string(),
  targetId: z.string(),
  enabled: z.boolean().optional(),
  latencyMs: z.number(),
  durationLabel: z.string(),
  executedAt: z.string(),
  health: z.record(z.string(), z.unknown()).optional(),
});

export const SystemHealthOverviewResponseSchema = z.object({
  status: z.string().optional(),
  postgresMaster: z.string().optional(),
  redisLeaseStore: z.string().optional(),
  outboxLagEvents: z.number().optional(),
  outboxFailedEvents: z.number().optional(),
  checkedAt: z.string().optional(),
  telemetry: z.record(z.string(), z.unknown()).optional(),
  services: z.array(z.record(z.string(), z.unknown())).optional(),
  infraNodes: z.array(z.record(z.string(), z.unknown())).optional(),
  dbNodes: z.array(z.record(z.string(), z.unknown())).optional(),
  integrations: z.array(z.record(z.string(), z.unknown())).optional(),
  cronJobs: z.array(z.record(z.string(), z.unknown())).optional(),
  runtimeControls: z.record(z.string(), z.boolean()).optional(),
  deployments: z.array(z.record(z.string(), z.unknown())).optional(),
}).passthrough();

export type SystemHealthDiagnosticsResult = z.infer<typeof SystemHealthDiagnosticsResponseSchema>;
export type SystemHealthActionResult = z.infer<typeof SystemHealthActionResponseSchema>;
export type SystemHealthOverviewData = z.infer<typeof SystemHealthOverviewResponseSchema>;
