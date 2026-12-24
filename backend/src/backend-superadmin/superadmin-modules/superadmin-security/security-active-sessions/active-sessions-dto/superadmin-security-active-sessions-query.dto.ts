// RESPONSIBILITY: Validated query DTO schema for active sessions listing (Rule 3, Rule 17, Rule 94).
// FLOW: SuperadminSecurityActiveSessionsQueryController -> SuperadminSecurityActiveSessionsService -> ListActiveSessionsQuerySchema

import { z } from 'zod';

import { SUPERADMIN_SECURITY_ACTIVE_SESSIONS_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-constants/superadmin-security-active-sessions-constants.js';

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
  format: z.enum(['json', 'rag']).optional(),
}).strict();

export type ListActiveSessionsQueryDto = z.infer<typeof ListActiveSessionsQuerySchema>;
