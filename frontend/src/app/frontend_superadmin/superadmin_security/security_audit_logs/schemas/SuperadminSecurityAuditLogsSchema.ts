// RESPONSIBILITY: Zod runtime validation schemas for superadmin_security/security_audit_logs API payloads.
// FLOW: superadmin_security_audit_logs.api.ts -> SuperadminSecurityAuditLogsSchema -> validated domain types.

import { z } from 'zod';

export const SecurityAuditLogItemSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform((v) => String(v)),
    actorId: z.string().optional(),
    actor_id: z.string().optional(),
    operation: z.string().default('—'),
    resourceType: z.string().optional(),
    resource_type: z.string().optional(),
    resourceId: z.string().optional(),
    resource_id: z.string().optional(),
    occurredAt: z.string().optional(),
    occurred_at: z.string().optional(),
  })
  .transform((row) => ({
    id: row.id,
    actorId: (row.actorId ?? row.actor_id ?? '').trim() || '—',
    operation: row.operation.trim() || '—',
    resourceType: (row.resourceType ?? row.resource_type ?? '').trim() || '—',
    resourceId: (row.resourceId ?? row.resource_id ?? '').trim() || '—',
    occurredAt: row.occurredAt ?? row.occurred_at ?? '',
  }));

export const SecurityAuditLogsPaginationMetaSchema = z.object({
  total: z.coerce.number().int().min(0),
  page: z.coerce.number().int().min(1),
  limit: z.coerce.number().int().min(1),
  totalPages: z.coerce.number().int().min(1),
  hasNextPage: z.boolean(),
  hasPrevPage: z.boolean(),
});

export const SecurityAuditLogsResponseSchema = z.object({
  total: z.coerce.number().int().min(0).optional(),
  items: z.array(SecurityAuditLogItemSchema),
  meta: SecurityAuditLogsPaginationMetaSchema.optional(),
});
