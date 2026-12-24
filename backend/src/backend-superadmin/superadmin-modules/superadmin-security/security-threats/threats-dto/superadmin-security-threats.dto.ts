// RESPONSIBILITY: Zod input validation schemas and inferred DTO types for security-threats.
// FLOW: controller/service -> superadmin-security-threats.dto.ts

import { isIP } from 'node:net';
import { z } from 'zod';

import { SUPERADMIN_SECURITY_THREATS_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-constants/superadmin-security-threats-constants.js';

const { PAGINATION, VALIDATION } = SUPERADMIN_SECURITY_THREATS_CONSTANTS;

export const ListSecurityThreatsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(PAGINATION.MAX_PAGE).default(PAGINATION.DEFAULT_PAGE),
    limit: z.coerce.number().int().min(1).max(PAGINATION.MAX_LIMIT).default(PAGINATION.DEFAULT_LIMIT),
    severity: z.enum(['ALL', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('ALL'),
    status: z.enum(['ALL', 'OPEN', 'MITIGATED']).default('ALL'),
    search: z.string().trim().max(VALIDATION.MAX_SEARCH_LENGTH).default(''),
  })
  .strict();

export const ReportThreatInputSchema = z
  .object({
    severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
    sourceIp: z
      .string()
      .trim()
      .refine((value) => isIP(value) !== 0, {
        message: 'sourceIp must be a valid IPv4 or IPv6 address.',
      }),
    description: z
      .string()
      .trim()
      .min(VALIDATION.MIN_DESCRIPTION_LENGTH, 'description must be between 3 and 500 characters.')
      .max(VALIDATION.MAX_DESCRIPTION_LENGTH),
    targetEmail: z.string().trim().max(VALIDATION.MAX_EMAIL_LENGTH).optional(),
    reason: z.string().trim().max(VALIDATION.MAX_REASON_LENGTH).optional(),
  })
  .strict();

export const ThreatIdSchema = z
  .string()
  .trim()
  .min(1, 'Threat ID is required.')
  .max(VALIDATION.MAX_ID_LENGTH);

export type ListSecurityThreatsQueryDto = z.infer<typeof ListSecurityThreatsQuerySchema>;
export type ReportThreatInputDto = z.infer<typeof ReportThreatInputSchema>;
