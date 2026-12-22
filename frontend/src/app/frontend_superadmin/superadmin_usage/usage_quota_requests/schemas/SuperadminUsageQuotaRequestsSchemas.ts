// schemas/SuperadminUsageQuotaRequestsSchemas.ts
import { z } from 'zod';

export const ApproveQuotaRequestSchema = z.object({
  requestId: z.string().min(1, { message: 'Request ID is required' }),
  approvedLimit: z.number().int().positive({ message: 'Approved limit must be greater than 0' }),
  addonFeeMonthlyInr: z.number().min(0, { message: 'Addon monthly fee must be 0 or greater' }).default(0),
  reviewNotes: z.string().max(500, { message: 'Notes must not exceed 500 characters' }).optional(),
});

export type ApproveQuotaRequestFormValues = z.infer<typeof ApproveQuotaRequestSchema>;

export const RejectQuotaRequestSchema = z.object({
  requestId: z.string().min(1, { message: 'Request ID is required' }),
  rejectionReason: z
    .string()
    .min(5, { message: 'Rejection reason must be at least 5 characters' })
    .max(500, { message: 'Rejection reason must not exceed 500 characters' }),
});

export type RejectQuotaRequestFormValues = z.infer<typeof RejectQuotaRequestSchema>;

export const QuotaUpgradeRequestRecordSchema = z.object({
  id: z.string(),
  libraryId: z.string(),
  libraryName: z.string(),
  planName: z.string().optional().default('Standard Plan'),
  resourceType: z.enum(['BRANCH', 'ADMIN', 'STAFF', 'MEMBER', 'STORAGE', 'SMS', 'WHATSAPP', 'API']),
  currentUsage: z.number().optional().default(0),
  currentLimit: z.number(),
  requestedLimit: z.number(),
  unit: z.string().optional().default('units'),
  businessJustification: z.string().optional().default(''),
  submittedBy: z
    .object({
      name: z.string().default('Library Admin'),
      email: z.string().default(''),
      role: z.string().default('Admin'),
    })
    .optional()
    .default({ name: 'Library Admin', email: '', role: 'Admin' }),
  submittedAt: z.string().optional(),
  requestedAt: z.string().optional(),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']),
  reviewedBy: z.string().optional(),
  reviewedAt: z.string().optional(),
  reviewNotes: z.string().optional(),
  rejectionReason: z.string().optional(),
  approvedLimit: z.number().optional(),
  addonFeeMonthlyInr: z.number().optional(),
}).passthrough();

export const QuotaRequestsKpisResponseSchema = z.object({
  totalRequests: z.number().default(0),
  pendingReviewCount: z.number().optional(),
  pendingCount: z.number().optional(),
  approvedCount: z.number().default(0),
  rejectedCount: z.number().default(0),
  branchExpansionRequestsCount: z.number().optional().default(0),
}).passthrough();

export const QuotaRequestsListEnvelopeSchema = z.object({
  items: z.array(QuotaUpgradeRequestRecordSchema),
  total: z.number().int().min(0).optional(),
  page: z.number().int().min(1).optional(),
  limit: z.number().int().min(1).optional(),
  summary: QuotaRequestsKpisResponseSchema.optional(),
});
