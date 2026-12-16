// RESPONSIBILITY: Zod runtime validation schemas for superadmin_security/security_threats.
// FLOW: API responses & forms -> SuperadminSecurityThreatsSchema -> typed DTOs

import { z } from 'zod';

export const SecurityThreatSeveritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
export const SecurityThreatStatusSchema = z.enum(['OPEN', 'MITIGATED']);

export const SecurityThreatRecordSchema = z.object({
  id: z.string().min(1),
  severity: SecurityThreatSeveritySchema,
  sourceIp: z.string().min(1),
  description: z.string().min(1),
  status: SecurityThreatStatusSchema,
  detectedAt: z.string().min(1),
  targetEmail: z.string().nullable().optional(),
  reason: z.string().nullable().optional(),
  mitigatedAt: z.string().nullable().optional(),
  mitigatedBy: z.string().nullable().optional(),
});

export const SecurityThreatCreateSchema = z.object({
  severity: SecurityThreatSeveritySchema,
  sourceIp: z.string().trim().min(3, 'Enter a valid IPv4 or IPv6 address.'),
  description: z.string().trim().min(3, 'Description must be at least 3 characters.').max(500),
  targetEmail: z.string().trim().max(160).optional(),
  reason: z.string().trim().max(120).optional(),
});

export const SecurityThreatsCountsSchema = z.object({
  total: z.coerce.number().int().nonnegative().default(0),
  openCount: z.coerce.number().int().nonnegative().default(0),
  mitigatedCount: z.coerce.number().int().nonnegative().default(0),
  criticalCount: z.coerce.number().int().nonnegative().default(0),
});

export const SecurityThreatsListPayloadSchema = z.object({
  items: z.array(SecurityThreatRecordSchema).default([]),
  total: z.coerce.number().int().nonnegative().default(0),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).default(25),
  totalPages: z.coerce.number().int().min(1).default(1),
  hasNext: z.boolean().default(false),
  hasPrev: z.boolean().default(false),
  counts: SecurityThreatsCountsSchema.default({
    total: 0,
    openCount: 0,
    mitigatedCount: 0,
    criticalCount: 0,
  }),
});

export type SecurityThreatSeverityDto = z.infer<typeof SecurityThreatSeveritySchema>;
export type SecurityThreatStatusDto = z.infer<typeof SecurityThreatStatusSchema>;
export type SecurityThreatRecordDto = z.infer<typeof SecurityThreatRecordSchema>;
export type SecurityThreatCreateDto = z.infer<typeof SecurityThreatCreateSchema>;
export type SecurityThreatsCountsDto = z.infer<typeof SecurityThreatsCountsSchema>;
export type SecurityThreatsListPayloadDto = z.infer<typeof SecurityThreatsListPayloadSchema>;
