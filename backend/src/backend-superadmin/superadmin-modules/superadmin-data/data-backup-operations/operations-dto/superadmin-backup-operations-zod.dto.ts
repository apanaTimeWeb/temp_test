// RESPONSIBILITY: Zod runtime validation schemas, actor type, and issue formatter for backup-operations (Rule 75 split).
// FLOW: SuperadminBackupOperationsService -> operations-dto/superadmin-backup-operations-zod.dto

import { z } from 'zod';

import {
  SUPERADMIN_BACKUP_ENCRYPTION_STANDARDS,
  SUPERADMIN_BACKUP_FREQUENCIES,
  SUPERADMIN_BACKUP_SCOPES,
  SUPERADMIN_BACKUP_STORAGE_TARGETS,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-constants/superadmin-backup-operations-constants.js';

const CRON_FIVE_FIELD_REGEX = /^[0-9*/,\-A-Za-z]+(\s+[0-9*/,\-A-Za-z]+){4}$/;

export const BackupTriggerSchema = z
  .object({
    scope: z.enum(SUPERADMIN_BACKUP_SCOPES),
    libraryId: z.string().uuid().optional(),
    snapshotLabel: z.string().trim().min(3).max(64).optional(),
    dualCloudSync: z.boolean().optional(),
    includeAuditLogs: z.boolean().optional(),
    reason: z.string().trim().min(5).max(255).optional(),
  })
  .strict()
  .refine((v) => v.scope !== 'TENANT_SNAPSHOT' || Boolean(v.libraryId), {
    message: 'libraryId UUID is required for TENANT_SNAPSHOT',
  });

export const BackupScheduleCreateSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    cronExpression: z.string().trim().min(9).max(64).regex(CRON_FIVE_FIELD_REGEX, 'Expected a 5-field cron expression'),
    scope: z.enum(SUPERADMIN_BACKUP_SCOPES),
    libraryId: z.string().uuid().optional(),
    enabled: z.boolean().optional(),
    isActive: z.boolean().optional(),
    frequency: z.enum(SUPERADMIN_BACKUP_FREQUENCIES).optional(),
    storageTarget: z.enum(SUPERADMIN_BACKUP_STORAGE_TARGETS).optional(),
    retentionDays: z.coerce.number().int().min(1).max(3650).optional(),
    encryptionStandard: z.enum(SUPERADMIN_BACKUP_ENCRYPTION_STANDARDS).optional(),
  })
  .strict()
  .refine((v) => v.scope !== 'TENANT_SNAPSHOT' || Boolean(v.libraryId), {
    message: 'libraryId UUID is required for TENANT_SNAPSHOT',
  });

export const BackupScheduleUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    cronExpression: z.string().trim().min(9).max(64).regex(CRON_FIVE_FIELD_REGEX, 'Expected a 5-field cron expression').optional(),
    scope: z.enum(SUPERADMIN_BACKUP_SCOPES).optional(),
    libraryId: z.string().uuid().optional(),
    enabled: z.boolean().optional(),
    isActive: z.boolean().optional(),
    frequency: z.enum(SUPERADMIN_BACKUP_FREQUENCIES).optional(),
    storageTarget: z.enum(SUPERADMIN_BACKUP_STORAGE_TARGETS).optional(),
    retentionDays: z.coerce.number().int().min(1).max(3650).optional(),
    encryptionStandard: z.enum(SUPERADMIN_BACKUP_ENCRYPTION_STANDARDS).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, {
    message: 'At least one field must be provided for schedule update',
  });

export const BackupScheduleToggleSchema = z
  .object({
    isActive: z.boolean().optional(),
    enabled: z.boolean().optional(),
  })
  .strict();

export interface SuperadminBackupOperationsActor {
  actorId: string;
  roleId: string;
  permissions: readonly string[];
}

export function formatZodIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => (issue.path.length > 0 ? `${issue.path.join('.')}: ${issue.message}` : issue.message))
    .join('; ');
}
