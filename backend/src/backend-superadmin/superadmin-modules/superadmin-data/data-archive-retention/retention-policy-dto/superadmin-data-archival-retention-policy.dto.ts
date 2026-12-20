// RESPONSIBILITY: Zod request/query validation schemas and actor contract for data-archival-retention-policy.
// FLOW: Controllers -> SuperadminDataArchivalRetentionPolicyService -> DTO schemas

import { z } from 'zod';

export const RETENTION_ENTITY_TYPES = [
  'CLOSED_PATRONS',
  'EXPIRED_CIRCULATION_LOGS',
  'INACTIVE_FINANCIAL_INVOICES',
  'SECURITY_AUDIT_TRAILS',
  'ARCHIVED_SEAT_LOGS',
] as const;

export const RETENTION_ACTIONS = ['ARCHIVE_TO_COLD_STORAGE', 'HARD_PURGE', 'LEGAL_HOLD'] as const;

export const STORAGE_TIERS = ['HOT_POSTGRES', 'WARM_S3_STANDARD', 'COLD_GLACIER_VAULT'] as const;

export const RetentionPolicySchema = z
  .object({
    archiveAfterDays: z.coerce.number().int().min(30).max(3650),
    purgeAfterDays: z.coerce.number().int().min(90).max(3650),
    legalHoldEnabled: z.boolean(),
  })
  .strict()
  .refine((v) => v.purgeAfterDays >= v.archiveAfterDays, {
    message: 'purgeAfterDays must be greater than or equal to archiveAfterDays',
  });

export const RetentionRuleInputSchema = z
  .object({
    ruleId: z.string().trim().min(1).max(120).optional(),
    id: z.string().trim().min(1).max(120).optional(),
    entityType: z.enum(RETENTION_ENTITY_TYPES).optional(),
    description: z.string().trim().min(1).max(500).optional(),
    retentionPeriodDays: z.coerce.number().int().min(30).max(3650).optional(),
    postRetentionAction: z.enum(RETENTION_ACTIONS).optional(),
    targetStorageTier: z.enum(STORAGE_TIERS).optional(),
    isEnabled: z.boolean().optional(),
    autoPurgeSchedule: z.enum(['DAILY', 'WEEKLY', 'MONTHLY']).optional(),
    archiveAfterDays: z.coerce.number().int().min(30).max(3650).optional(),
    purgeAfterDays: z.coerce.number().int().min(90).max(3650).optional(),
    legalHoldEnabled: z.boolean().optional(),
  })
  .strict()
  .refine((v) => v.archiveAfterDays !== undefined || v.retentionPeriodDays !== undefined, {
    message: 'Either archiveAfterDays or retentionPeriodDays must be provided',
  })
  .refine(
    (v) => {
      const archiveDays = v.archiveAfterDays ?? v.retentionPeriodDays ?? 365;
      const purgeDays = v.purgeAfterDays ?? Math.min(3650, Math.max(90, archiveDays * 2));
      return purgeDays >= archiveDays;
    },
    { message: 'purgeAfterDays must be greater than or equal to archiveAfterDays' },
  );

export const LegalHoldToggleSchema = z
  .object({
    legalHold: z.boolean().optional(),
    reason: z.string().trim().min(5).max(500).optional(),
  })
  .strict();

export const PolicyFormatQuerySchema = z.enum(['json', 'rag']).optional();

export const ArchiveRecordFilterSchema = z
  .object({
    entityType: z.enum([...RETENTION_ENTITY_TYPES, 'ALL']).optional(),
    storageTier: z.enum([...STORAGE_TIERS, 'ALL']).optional(),
  })
  .strict();

export interface SuperadminDataArchivalActor {
  actorId: string;
  roleId: string;
  permissions: readonly string[];
}

export function formatZodIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => (issue.path.length > 0 ? `${issue.path.join('.')}: ${issue.message}` : issue.message))
    .join('; ');
}
