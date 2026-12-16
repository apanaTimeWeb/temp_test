// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/schemas/superadmin_data_archive_retention.schemas.ts
/**
 * @file superadmin_data_archive_retention.schemas.ts
 * @description Zod validation schemas for Data Retention Policies and Legal Holds.
 */

import { z } from 'zod';

export const UpdateRetentionRuleSchema = z.object({
  ruleId: z.string().min(1, 'Rule ID is required'),
  entityType: z.string().optional(),
  description: z.string().optional(),
  retentionPeriodDays: z.number().int().min(30, 'Retention period must be at least 30 days').max(3650, 'Retention cannot exceed 10 years (3650 days)'),
  postRetentionAction: z.enum(['ARCHIVE_TO_COLD_STORAGE', 'HARD_PURGE', 'LEGAL_HOLD']),
  targetStorageTier: z.enum(['HOT_POSTGRES', 'WARM_S3_STANDARD', 'COLD_GLACIER_VAULT']),
  isEnabled: z.boolean(),
});

export const LegalHoldToggleSchema = z.object({
  recordId: z.string().min(1, 'Record ID is required'),
  legalHold: z.boolean().optional(),
  reason: z.string().min(5, 'Legal justification reason is required (min 5 characters)'),
});

export const ArchiveOverviewResponseSchema = z.object({
  totalArchivedRecords: z.coerce.number().nonnegative().optional(),
  totalArchivedCount: z.coerce.number().nonnegative().optional(),
  totalColdStorageBytes: z.coerce.number().nonnegative().optional().default(0),
  activeRetentionRulesCount: z.coerce.number().nonnegative().optional().default(1),
  activeLegalHoldsCount: z.coerce.number().nonnegative().optional().default(0),
  legalHoldEnabled: z.boolean().optional(),
});

export const RetentionRuleResponseSchema = z.object({
  id: z.string().min(1),
  entityType: z.enum(['CLOSED_PATRONS', 'EXPIRED_CIRCULATION_LOGS', 'INACTIVE_FINANCIAL_INVOICES', 'SECURITY_AUDIT_TRAILS', 'ARCHIVED_SEAT_LOGS']).optional().default('SECURITY_AUDIT_TRAILS'),
  description: z.string().optional().default('Configured retention policy'),
  retentionPeriodDays: z.coerce.number().int().positive().optional(),
  archiveAfterDays: z.coerce.number().int().positive().optional(),
  postRetentionAction: z.enum(['ARCHIVE_TO_COLD_STORAGE', 'HARD_PURGE', 'LEGAL_HOLD']).optional().default('ARCHIVE_TO_COLD_STORAGE'),
  targetStorageTier: z.enum(['HOT_POSTGRES', 'WARM_S3_STANDARD', 'COLD_GLACIER_VAULT']).optional().default('COLD_GLACIER_VAULT'),
  isEnabled: z.boolean().optional(),
  legalHoldEnabled: z.boolean().optional(),
  legalHoldCount: z.coerce.number().nonnegative().optional().default(0),
  autoPurgeSchedule: z.string().optional().default('MONTHLY'),
  lastRunAt: z.string().nullable().optional().default(null),
  nextRunAt: z.string().optional().default(''),
});

export const ArchivedRecordResponseSchema = z.object({
  id: z.string().min(1),
  entityType: z.enum(['CLOSED_PATRONS', 'EXPIRED_CIRCULATION_LOGS', 'INACTIVE_FINANCIAL_INVOICES', 'SECURITY_AUDIT_TRAILS', 'ARCHIVED_SEAT_LOGS']),
  tenantId: z.string().optional().default(''),
  tenantName: z.string().optional().default('Platform'),
  recordIdentifier: z.string().optional(),
  summary: z.string().optional().default(''),
  archivedAt: z.string(),
  storageTier: z.enum(['HOT_POSTGRES', 'WARM_S3_STANDARD', 'COLD_GLACIER_VAULT']),
  isLegalHold: z.boolean().default(false),
  sizeBytes: z.coerce.number().nonnegative().default(0),
  originalCreatedAt: z.string().optional(),
  purgeScheduledAt: z.string().nullable().optional().default(null),
  status: z.string().optional().default('ARCHIVED'),
});

export type UpdateRetentionRuleFormData = z.infer<typeof UpdateRetentionRuleSchema>;
export type LegalHoldToggleFormData = z.infer<typeof LegalHoldToggleSchema>;
