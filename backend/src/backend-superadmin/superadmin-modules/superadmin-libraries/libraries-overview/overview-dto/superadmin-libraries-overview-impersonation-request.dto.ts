// RESPONSIBILITY: Request DTO for audited Superadmin support impersonation request (Rule 3, Rule 30, Rule 116).
// FLOW: controllers/services -> SuperadminLibrariesOverviewImpersonationRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { z } from 'zod';

export const LibraryImpersonationRequestSchema = z
  .object({
    reason: z.string().trim().min(5).max(500),
    ticketRef: z.string().trim().min(1).max(100).optional(),
    targetUserId: z.string().uuid().optional(),
    ticketId: z.string().uuid().optional(),
  })
  .strict();

export type LibraryImpersonationInput = z.infer<typeof LibraryImpersonationRequestSchema>;

/**
 * Strongly-typed request DTO for initiating a time-boxed, audited impersonation grant.
 */
export class SuperadminLibrariesOverviewImpersonationRequestDto {
  @ApiProperty()
  declare reason: string;
  @ApiPropertyOptional()
  declare ticketRef?: string;
  @ApiPropertyOptional()
  declare targetUserId?: string;
  @ApiPropertyOptional()
  declare ticketId?: string;
}
