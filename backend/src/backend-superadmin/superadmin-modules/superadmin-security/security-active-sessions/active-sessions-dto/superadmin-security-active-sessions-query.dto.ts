// RESPONSIBILITY: Validated query DTO schema for active sessions listing (Rule 3, Rule 17, Rule 94).
// FLOW: SuperadminSecurityActiveSessionsQueryController -> SuperadminSecurityActiveSessionsService -> ListActiveSessionsQuerySchema

import { z } from 'zod';

import { SUPERADMIN_SECURITY_ACTIVE_SESSIONS_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-constants/superadmin-security-active-sessions-constants.js';

function isValidIsoCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export const ListActiveSessionsQuerySchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(SUPERADMIN_SECURITY_ACTIVE_SESSIONS_CONSTANTS.MAX_PAGE)
    .default(SUPERADMIN_SECURITY_ACTIVE_SESSIONS_CONSTANTS.DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(SUPERADMIN_SECURITY_ACTIVE_SESSIONS_CONSTANTS.MAX_LIMIT)
    .default(SUPERADMIN_SECURITY_ACTIVE_SESSIONS_CONSTANTS.DEFAULT_LIMIT),
  scope: z.enum(['all', 'superadmin', 'library_admin']).default('all'),
  search: z
    .string()
    .trim()
    .max(SUPERADMIN_SECURITY_ACTIVE_SESSIONS_CONSTANTS.MAX_SEARCH_LENGTH)
    .optional(),
  dateFrom: z.string().refine(isValidIsoCalendarDate, { message: 'dateFrom must be a valid YYYY-MM-DD calendar date' }).optional(),
  dateTo: z.string().refine(isValidIsoCalendarDate, { message: 'dateTo must be a valid YYYY-MM-DD calendar date' }).optional(),
  format: z.enum(['json', 'rag']).optional(),
}).strict();

export type ListActiveSessionsQueryDto = z.infer<typeof ListActiveSessionsQuerySchema>;
