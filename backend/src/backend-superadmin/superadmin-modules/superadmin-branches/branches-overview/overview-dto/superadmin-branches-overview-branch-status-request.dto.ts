// RESPONSIBILITY: Request DTO and Zod schema for branch lifecycle status transitions (Rule 3 & Rule 116).
// FLOW: controllers/services -> SuperadminBranchesOverviewBranchStatusRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { z } from 'zod';

import { SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-constants/superadmin-branches-overview-constants.js';

import type { BranchOperatingStatus } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';

export const BranchStatusRequestSchema = z
  .object({
    status: z.enum(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.STATUSES),
    reason: z.string().trim().min(5).max(500).optional(),
    expectedRevision: z.number().int().min(0).optional(),
  })
  .strict();

export class SuperadminBranchesOverviewBranchStatusRequestDto {
  @ApiProperty()
  declare status: BranchOperatingStatus;
  @ApiPropertyOptional()
  declare reason?: string;
  @ApiPropertyOptional({ description: 'Optional optimistic concurrency revision.' })
  declare expectedRevision?: number;
}
