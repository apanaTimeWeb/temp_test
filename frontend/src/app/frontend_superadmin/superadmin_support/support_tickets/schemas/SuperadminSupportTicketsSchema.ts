// RESPONSIBILITY: Zod runtime schemas for support_tickets API contracts and mutation payloads.
// FLOW: api/superadmin_support_tickets_overview.api.ts -> SuperadminSupportTicketsSchema -> validated UI/backend contracts

import { z } from 'zod';

export const SupportTicketSummarySchema = z.object({
  total: z.number().int().min(0),
  openCount: z.number().int().min(0),
  slaBreachCount: z.number().int().min(0),
  resolvedCount: z.number().int().min(0).optional().default(0),
  avgFirstResponseMinutes: z.number().nullable().optional(),
  slaCompliancePercent: z.number().nullable().optional(),
});

export const SupportTicketLibraryOptionSchema = z.object({
  id: z.string().min(1),
  code: z.string().default(''),
  name: z.string().min(1),
  city: z.string().default(''),
  ownerName: z.string().nullable().optional(),
  contactEmail: z.string().nullable().optional(),
  contactPhone: z.string().nullable().optional(),
  status: z.string().default('ACTIVE'),
});

export const SupportTicketLibrariesResponseSchema = z.object({
  items: z.array(SupportTicketLibraryOptionSchema),
});

export const SupportTicketAgentOptionSchema = z.object({
  id: z.string().min(1),
  displayName: z.string().min(1),
  email: z.string().default(''),
  roleName: z.string().default('superadmin'),
});

export const SupportTicketAgentsResponseSchema = z.object({
  items: z.array(SupportTicketAgentOptionSchema),
});

export const SupportTicketsListResponseSchema = z.object({
  total: z.number().int().min(0).optional(),
  page: z.number().int().min(1).optional(),
  limit: z.number().int().min(1).optional(),
  summary: SupportTicketSummarySchema.optional(),
  items: z.array(z.record(z.string(), z.unknown())),
});

export const SupportTicketMutationResponseSchema = z.object({
  ticket: z.record(z.string(), z.unknown()),
  auditAction: z.string(),
});

export const SupportTicketCreatePayloadSchema = z.object({
  libraryId: z.string().trim().min(1),
  tenantName: z.string().trim().min(1),
  category: z.string().trim().min(1),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']),
  subject: z.string().trim().min(3),
  desc: z.string().trim().optional(),
  contact: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  email: z.string().trim().optional(),
  messages: z.array(z.record(z.string(), z.unknown())).optional(),
});

export const SupportTicketTransitionPayloadSchema = z.object({
  status: z.enum(['Open', 'In-Progress', 'Escalated', 'Resolved', 'Closed', 'Reopened']),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']).optional(),
  assignedTo: z.string().trim().optional(),
  escalatedTo: z.string().trim().optional(),
  escalation: z.record(z.string(), z.unknown()).optional(),
  resolutionNotes: z.string().trim().optional(),
  resolution: z.record(z.string(), z.unknown()).optional(),
  internalNotes: z.array(z.record(z.string(), z.unknown())).optional(),
  attachmentsList: z.array(z.record(z.string(), z.unknown())).optional(),
  timeLimitedAccess: z.record(z.string(), z.unknown()).optional(),
  messages: z.array(z.record(z.string(), z.unknown())).optional(),
  replies: z.number().int().min(0).optional(),
  hasAttachment: z.boolean().optional(),
});

export type SupportTicketsSummaryContract = z.infer<typeof SupportTicketSummarySchema>;
export type SupportTicketsListContract = z.infer<typeof SupportTicketsListResponseSchema>;
export type SupportTicketMutationContract = z.infer<typeof SupportTicketMutationResponseSchema>;
export type SupportTicketLibraryOptionContract = z.infer<typeof SupportTicketLibraryOptionSchema>;
export type SupportTicketAgentOptionContract = z.infer<typeof SupportTicketAgentOptionSchema>;

export const SupportTicketCreateFormSchema = z.object({
  libraryId: z.string().trim().min(1, 'CREATE_ERR_LIBRARY_REQUIRED').max(120),
  tenant: z.string().trim().min(1, 'CREATE_ERR_LIBRARY_REQUIRED').max(160),
  contact: z.string().trim().max(120).optional().default(''),
  phone: z.string().trim().max(24).optional().default(''),
  email: z.string().trim().max(254).optional().default(''),
  category: z.string().trim().min(1).max(80),
  priority: z.enum(['Urgent', 'High', 'Medium', 'Low']),
  subject: z.string().trim().min(3, 'CREATE_ERR_SUBJECT_REQUIRED').max(240),
  desc: z.string().trim().min(1, 'CREATE_ERR_DESC_REQUIRED').max(5000),
});

export type SupportTicketCreateFormValues = z.infer<typeof SupportTicketCreateFormSchema>;
