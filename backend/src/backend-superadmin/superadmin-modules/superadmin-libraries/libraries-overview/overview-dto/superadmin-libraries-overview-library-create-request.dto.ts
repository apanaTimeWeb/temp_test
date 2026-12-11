// RESPONSIBILITY: Request DTO and Zod schema for creating a library tenant (Rule 3 & Rule 116).
// FLOW: controllers/services -> SuperadminLibrariesOverviewLibraryCreateRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { z } from 'zod';

import { SUPERADMIN_LIBRARIES_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-constants/superadmin-libraries-overview-constants.js';

export const LibraryCreateRequestSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    libraryCode: z.string().trim().min(2).max(32).regex(/^[A-Z0-9_-]+$/),
    owner: z.string().trim().min(1).max(120),
    email: z.string().trim().email().max(254),
    phone: z.string().trim().max(32),
    gstNumber: z.string().trim().max(32).optional(),
    location: z.string().trim().min(1).max(120),
    city: z.string().trim().min(1).max(80),
    state: z.enum(SUPERADMIN_LIBRARIES_OVERVIEW_CONSTANTS.INDIAN_STATES_AND_UTS).optional(),
    planId: z.string().uuid(),
    adminPanelEnabled: z.boolean().default(true),
  })
  .strict();

/**
 * Strongly-typed request DTO for `POST /api/v1/superadmin/libraries`.
 * Intent: Validate organization details, owner email, and initial plan selection.
 * Edge Cases: Rejects unknown fields (Rule 37).
 * Side Effects: None.
 * AI Notes: OpenAPI schema contract per Rule 116.
 */
export class SuperadminLibrariesOverviewLibraryCreateRequestDto {
  @ApiProperty()
  declare name: string;
  @ApiProperty()
  declare libraryCode: string;
  @ApiProperty()
  declare owner: string;
  @ApiProperty()
  declare email: string;
  @ApiProperty()
  declare phone: string;
  @ApiPropertyOptional()
  declare gstNumber?: string;
  @ApiProperty()
  declare location: string;
  @ApiProperty()
  declare city: string;
  @ApiPropertyOptional()
  declare state?: string;
  @ApiProperty()
  declare planId: string;
  @ApiProperty()
  declare adminPanelEnabled: boolean;
}
