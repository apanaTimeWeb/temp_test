// RESPONSIBILITY: Zod runtime schemas for system_audit_logs API contracts.
// FLOW: superadmin_audit_logs_overview.api.ts -> SuperadminAuditLogsSchema -> validated response payloads

import { z } from 'zod';

export const SystemAuditLogsSummarySchema = z.object({
  total: z.number().int().min(0),
  createdCount: z.number().int().min(0),
  deletedCount: z.number().int().min(0),
  uniqueActors: z.number().int().min(0),
});

export const SystemAuditLogsListResponseSchema = z.object({
  total: z.number().int().min(0).optional(),
  page: z.number().int().min(1).optional(),
  limit: z.number().int().min(1).optional(),
  summary: SystemAuditLogsSummarySchema.optional(),
  items: z.array(z.record(z.string(), z.unknown())),
});

export type SystemAuditLogsSummaryContract = z.infer<typeof SystemAuditLogsSummarySchema>;
export type SystemAuditLogsListContract = z.infer<typeof SystemAuditLogsListResponseSchema>;
