// RESPONSIBILITY: Request DTO and Zod schema for branch lifecycle status transitions (Rule 3 & Rule 116).
// FLOW: CommandController -> superadmin-branches-overview-branch-status-request.dto.ts -> BranchStatusService.

import { z } from 'zod';
import { SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS } from '../overview-constants/superadmin-branches-overview-constants.ts';
import type { BranchOperatingStatus } from '../overview-types/superadmin-branches-overview-types.ts';

export const BranchStatusRequestSchema = z
  .object({
    status: z.enum(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.STATUSES),
    reason: z.string().trim().min(5).max(500).optional(),
  })
  .strict();

export class SuperadminBranchesOverviewBranchStatusRequestDto {
  declare status: BranchOperatingStatus;
  declare reason?: string;
}
