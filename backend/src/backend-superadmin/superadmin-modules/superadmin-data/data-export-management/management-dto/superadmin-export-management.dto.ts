// RESPONSIBILITY: Zod validation schemas, actor context, and issue formatter for data-export-management.
// FLOW: Controllers / Service -> management-dto/superadmin-export-management.dto

import { z } from 'zod';

export const EXPORT_DATASETS = ['SUBSCRIPTIONS', 'INVOICES', 'USAGE', 'AUDIT_LOGS'] as const;
export const EXPORT_SCOPES = ['TENANT', 'BRANCH'] as const;
export const EXPORT_FORMATS = ['CSV', 'JSON', 'XLSX', 'ENCRYPTED_ZIP', 'CSV_ARCHIVE', 'SQL_DUMP'] as const;
export const EXPORT_STATUSES = ['QUEUED', 'PROCESSING', 'READY', 'CANCELLED', 'FAILED'] as const;

export const ExportJobRequestSchema = z
  .object({
    dataset: z.enum(EXPORT_DATASETS).optional(),
    scope: z.enum(EXPORT_SCOPES).optional(),
    format: z.enum(EXPORT_FORMATS),
    libraryId: z.string().uuid().optional(),
    tenantId: z.string().uuid().optional(),
    branchId: z.string().uuid().nullable().optional(),
    entities: z.array(z.string().trim().min(1).max(64)).min(1).optional(),
    encryptionPassword: z.string().max(128).nullable().optional(),
    reason: z.string().trim().min(1).max(500).optional(),
  })
  .strict()
  .refine((v) => Boolean(v.dataset) || Boolean(v.scope && (v.tenantId || v.libraryId)), {
    message: 'Either dataset or scope + tenantId/libraryId must be provided',
  })
  .refine((v) => v.scope !== 'BRANCH' || Boolean(v.branchId), {
    message: 'branchId UUID is required when scope is BRANCH',
  });

export const ExportJobFilterSchema = z
  .object({
    dataset: z.enum(EXPORT_DATASETS).optional(),
    scope: z.enum(EXPORT_SCOPES).optional(),
    format: z.enum(EXPORT_FORMATS).optional(),
    status: z.enum(EXPORT_STATUSES).optional(),
    libraryId: z.string().uuid().optional(),
    page: z.coerce.number().int().min(1).max(1000).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

export const ExportResponseFormatSchema = z.enum(['json', 'rag']).optional();
export const ExportJobIdSchema = z.string().uuid();

export interface SuperadminActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
}

export function formatZodIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => (issue.path.length > 0 ? `${issue.path.join('.')}: ${issue.message}` : issue.message))
    .join('; ');
}
