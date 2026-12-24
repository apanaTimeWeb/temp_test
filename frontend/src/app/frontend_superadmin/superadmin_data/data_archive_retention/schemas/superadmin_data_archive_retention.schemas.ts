// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/schemas/superadmin_data_archive_retention.schemas.ts
/**
 * @file superadmin_data_archive_retention.schemas.ts
 * @description Zod validation schemas for Data Retention Policies, Creation, Sweeps, and Legal Holds.
 */

import { z } from 'zod';

const ENTITY_ENUM = z.enum([
  'CLOSED_PATRONS',
  'EXPIRED_CIRCULATION_LOGS',
  'INACTIVE_FINANCIAL_INVOICES',
  'SECURITY_AUDIT_TRAILS',
  'ARCHIVED_SEAT_LOGS',
]);
const ACTION_ENUM = z.enum(['ARCHIVE_TO_COLD_STORAGE', 'HARD_PURGE', 'LEGAL_HOLD']);
const TIER_ENUM = z.enum(['HOT_POSTGRES', 'WARM_S3_STANDARD', 'COLD_GLACIER_VAULT']);
const SCHEDULE_ENUM = z.enum(['DAILY', 'WEEKLY', 'MONTHLY']);

export const RetentionRuleFormSchema = z.object({
  ruleId: z.string().optional(),
  entityType: ENTITY_ENUM,
  description: z.string().trim().min(5, 'Description must be at least 5 characters').max(500),
  retentionPeriodDays: z.number().int().min(30, 'Retention period must be at least 30 days').max(3650, 'Retention cannot exceed 10 years (3650 days)'),
  postRetentionAction: ACTION_ENUM,
  targetStorageTier: TIER_ENUM,
  autoPurgeSchedule: SCHEDULE_ENUM.default('MONTHLY'),
  isEnabled: z.boolean(),
});

export const UpdateRetentionRuleSchema = z.object({
  ruleId: z.string().min(1, 'Rule ID is required'),
  entityType: z.string().optional(),
  description: z.string().optional(),
  retentionPeriodDays: z.number().int().min(30, 'Retention period must be at least 30 days').max(3650, 'Retention cannot exceed 10 years (3650 days)'),
  postRetentionAction: ACTION_ENUM,
  targetStorageTier: TIER_ENUM,
  autoPurgeSchedule: SCHEDULE_ENUM.optional(),
  isEnabled: z.boolean(),
});

export const CreateRetentionRuleSchema = z.object({
  entityType: ENTITY_ENUM,
  description: z.string().trim().min(5, 'Description must be at least 5 characters').max(500),
  retentionPeriodDays: z.number().int().min(30, 'Retention period must be at least 30 days').max(3650, 'Retention cannot exceed 10 years (3650 days)'),
  postRetentionAction: ACTION_ENUM,
  targetStorageTier: TIER_ENUM,
  autoPurgeSchedule: SCHEDULE_ENUM,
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
  activeRetentionRulesCount: z.coerce.number().nonnegative().optional().default(0),
  activeLegalHoldsCount: z.coerce.number().nonnegative().optional().default(0),
  legalHoldEnabled: z.boolean().optional(),
});

export const RetentionRuleResponseSchema = z.object({
  id: z.string().min(1),
  entityType: ENTITY_ENUM.optional().default('SECURITY_AUDIT_TRAILS'),
  description: z.string().optional().default('Configured retention policy'),
  retentionPeriodDays: z.coerce.number().int().positive().optional(),
  archiveAfterDays: z.coerce.number().int().positive().optional(),
  postRetentionAction: ACTION_ENUM.optional().default('ARCHIVE_TO_COLD_STORAGE'),
  targetStorageTier: TIER_ENUM.optional().default('COLD_GLACIER_VAULT'),
  isEnabled: z.boolean().optional(),
  legalHoldEnabled: z.boolean().optional(),
  legalHoldCount: z.coerce.number().nonnegative().optional().default(0),
  autoPurgeSchedule: z.string().optional().default('MONTHLY'),
  lastRunAt: z.string().nullable().optional().default(null),
  nextRunAt: z.string().optional().default(''),
});

export const ArchivedRecordResponseSchema = z.object({
  id: z.string().min(1),
  entityType: ENTITY_ENUM,
  tenantId: z.string().optional().default(''),
  tenantName: z.string().optional().default('Platform'),
  recordIdentifier: z.string().optional(),
  summary: z.string().optional().default(''),
  archivedAt: z.string(),
  storageTier: TIER_ENUM,
  isLegalHold: z.boolean().default(false),
  sizeBytes: z.coerce.number().nonnegative().default(0),
  originalCreatedAt: z.string().optional(),
  purgeScheduledAt: z.string().nullable().optional().default(null),
  status: z.string().optional().default('ARCHIVED'),
});

export type RetentionRuleFormData = z.infer<typeof RetentionRuleFormSchema>;
export type UpdateRetentionRuleFormData = z.infer<typeof UpdateRetentionRuleSchema>;
export type LegalHoldToggleFormData = z.infer<typeof LegalHoldToggleSchema>;
