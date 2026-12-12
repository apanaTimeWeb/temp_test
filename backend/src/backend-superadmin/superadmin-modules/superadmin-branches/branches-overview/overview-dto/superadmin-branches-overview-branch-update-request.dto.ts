// RESPONSIBILITY: Request DTO and Zod schema for updating a branch (Rule 3 & Rule 116).
// FLOW: controllers/services -> SuperadminBranchesOverviewBranchUpdateRequestDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { z } from 'zod';

import { SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-constants/superadmin-branches-overview-constants.js';

export const BranchUpdateRequestSchema = z
  .object({
    name: z.string().trim().min(3).max(100).optional(),
    city: z.string().trim().min(2).max(80).optional(),
    state: z.enum(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.INDIAN_STATES_AND_UTS).optional(),
    address: z.string().trim().min(5).max(300).optional(),
    capacity: z.number().int().min(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.MIN_CAPACITY_SEATS).max(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.MAX_CAPACITY_SEATS).optional(),
    shifts: z.number().int().min(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.MIN_SHIFTS).max(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.MAX_SHIFTS).optional(),
    workingHours: z.string().trim().min(1).max(80).optional(),
    weeklyHolidays: z.string().trim().max(80).optional(),
  })
  .strict();

export class SuperadminBranchesOverviewBranchUpdateRequestDto {
  @ApiPropertyOptional()
  declare name?: string;
  @ApiPropertyOptional()
  declare city?: string;
  @ApiPropertyOptional()
  declare state?: string;
  @ApiPropertyOptional()
  declare address?: string;
  @ApiPropertyOptional()
  declare capacity?: number;
  @ApiPropertyOptional()
  declare shifts?: number;
  @ApiPropertyOptional()
  declare workingHours?: string;
  @ApiPropertyOptional()
  declare weeklyHolidays?: string;
}
