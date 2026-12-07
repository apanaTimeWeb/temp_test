// RESPONSIBILITY: Request DTO and Zod schema for safe branch closure (Rule 3 & Rule 116).
// FLOW: CommandController -> superadmin-branches-overview-branch-close-request.dto.ts -> BranchCloseService.

import { z } from 'zod';

export const BranchCloseRequestSchema = z
  .object({
    branchId: z.string().uuid(),
    outstandingBooks: z.number().int().max(0),
    memberDuesMinor: z.number().int().max(0),
    closureNotes: z.string().trim().min(5).max(1000),
  })
  .strict();

export class SuperadminBranchesOverviewBranchCloseRequestDto {
  declare branchId: string;
  declare outstandingBooks: number;
  declare memberDuesMinor: number;
  declare closureNotes: string;
}
