// RESPONSIBILITY: Request DTO for audited Superadmin support impersonation request (Rule 3, Rule 30, Rule 116).
// FLOW: CommandController -> superadmin-libraries-overview-impersonation-request.dto.ts -> ImpersonationService.

import { z } from 'zod';

export const LibraryImpersonationRequestSchema = z
  .object({
    targetUserId: z.string().uuid(),
    reason: z.string().trim().min(10).max(500),
    ticketId: z.string().uuid().optional(),
  })
  .strict();

/**
 * Strongly-typed request DTO for initiating a time-boxed, audited impersonation grant.
 */
export class SuperadminLibrariesOverviewImpersonationRequestDto {
  declare targetUserId: string;
  declare reason: string;
  declare ticketId?: string;
}
