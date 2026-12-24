// schemas/superadmin_data_backup_operations.schemas.ts
// Zod runtime validation schemas for Superadmin Data Backup Operations

import { z } from 'zod';

export const SuperadminBackupScheduleSchema = z
  .object({
    name: z.string().min(3, 'Name must be at least 3 characters').max(64),
    frequency: z.enum(['HOURLY_WAL', 'DAILY', 'TWICE_DAILY', 'WEEKLY']),
    cronExpression: z.string().min(5, 'Invalid cron expression'),
    scope: z.enum(['FULL_PLATFORM', 'TENANT_DATABASES', 'TENANT_SNAPSHOT', 'BINARY_BLOBS']),
    libraryId: z.string().uuid('Select a valid library').optional().or(z.literal('')),
    storageTarget: z.enum(['LOCAL_DISK', 'DUAL_REGION', 'PRIMARY_ONLY', 'GLACIER_ARCHIVE']),
    retentionDays: z.number().min(1, 'Retention must be at least 1 day').max(3650),
    encryptionStandard: z.enum(['NONE', 'AES_256_GCM', 'CHACHA20']),
    isActive: z.boolean(),
  })
  .refine((v) => v.scope !== 'TENANT_SNAPSHOT' || Boolean(v.libraryId && v.libraryId.trim()), {
    message: 'Select a target library for TENANT_SNAPSHOT scope',
    path: ['libraryId'],
  });

export type SuperadminBackupScheduleFormValues = z.infer<typeof SuperadminBackupScheduleSchema>;

export const SuperadminFullPlatformBackupRequestSchema = z
  .object({
    snapshotLabel: z.string().min(3, 'Label must be at least 3 characters').max(64),
    scope: z.enum(['FULL_PLATFORM', 'TENANT_DATABASES', 'TENANT_SNAPSHOT', 'BINARY_BLOBS']),
    libraryId: z.string().uuid('Select a valid library').optional().or(z.literal('')),
    dualCloudSync: z.boolean(),
    includeAuditLogs: z.boolean(),
    reason: z.string().min(5, 'Audit memo must be at least 5 characters').max(255),
  })
  .refine((v) => v.scope !== 'TENANT_SNAPSHOT' || Boolean(v.libraryId && v.libraryId.trim()), {
    message: 'Select a target library for TENANT_SNAPSHOT scope',
    path: ['libraryId'],
  });

export const SuperadminBackupScheduleRecordSchema = z.object({
  id: z.string().min(1),
  name: z.string().optional(),
  frequency: z.enum(['HOURLY_WAL', 'DAILY', 'TWICE_DAILY', 'WEEKLY']).optional().default('DAILY'),
  cronExpression: z.string().optional().default('0 2 * * *'),
  scope: z.string().optional().default('FULL_PLATFORM'),
  libraryId: z.string().optional().nullable(),
  storageTarget: z.string().optional().default('LOCAL_DISK'),
  retentionDays: z.coerce.number().int().min(1).max(3650).optional().default(30),
  encryptionStandard: z.enum(['NONE', 'AES_256_GCM', 'CHACHA20']).optional().default('NONE'),
  isActive: z.boolean().optional(),
  enabled: z.boolean().optional(),
  status: z.string().optional(),
  lastRunTimestamp: z.string().optional(),
  lastRunStatus: z.enum(['SUCCESS', 'VERIFIED', 'FAILED', 'IN_PROGRESS']).optional(),
  nextRunTimestamp: z.string().optional(),
  createdAt: z.string().optional(),
});

export const SuperadminFullBackupResponseSchema = z.object({
  snapshotId: z.string().optional(),
  id: z.string().optional(),
  status: z.string().optional().default('QUEUED'),
  estimatedCompletionTime: z.string().optional().default('2 minutes'),
});

export type SuperadminFullPlatformBackupFormValues = z.infer<typeof SuperadminFullPlatformBackupRequestSchema>;
