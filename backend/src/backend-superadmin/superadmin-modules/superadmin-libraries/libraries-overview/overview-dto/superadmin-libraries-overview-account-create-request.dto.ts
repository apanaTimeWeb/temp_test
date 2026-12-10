import { ApiProperty } from '@nestjs/swagger';
// RESPONSIBILITY: Request DTO and Zod schema for provisioning a Library Admin account (Rule 3 & Rule 116).
// FLOW: CommandController -> superadmin-libraries-overview-account-create-request.dto.ts -> AccountCreateService.

import { z } from 'zod';

export const LibraryAccountCreateRequestSchema = z
  .object({
    adminName: z.string().trim().min(2).max(120),
    adminEmail: z.string().trim().email().max(254),
    mobileNumber: z.string().trim().min(7).max(24),
    mfaEnforced: z.boolean().default(true),
  })
  .strict();

/**
 * Strongly-typed request DTO for creating/inviting a Library Admin account.
 * Intent: Enforce email/phone format and invite-only credential setup (`secure_invitation_link`).
 * Edge Cases: Never accepts raw passwords over Superadmin API.
 * Side Effects: None.
 * AI Notes: Mirrors `LibraryMainAdminAccount` in frontend.
 */
export class SuperadminLibrariesOverviewAccountCreateRequestDto {
  @ApiProperty()
  declare adminName: string;
  @ApiProperty()
  declare adminEmail: string;
  @ApiProperty()
  declare mobileNumber: string;
  @ApiProperty()
  declare mfaEnforced: boolean;
}
