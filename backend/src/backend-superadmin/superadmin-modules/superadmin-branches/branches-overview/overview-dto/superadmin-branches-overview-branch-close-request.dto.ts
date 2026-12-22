// RESPONSIBILITY: Request DTO and Zod schema for safe branch closure (Rule 3 & Rule 116).
// FLOW: SuperadminBranchesOverviewBranchCloseService -> SuperadminBranchesOverviewBranchCloseRequestDto

import { ApiProperty } from '@nestjs/swagger';

import { z } from 'zod';

export const BranchCloseRequestSchema = z
  .object({
    branchId: z.string().uuid(),
    outstandingBooks: z.number().int().min(0).max(0),
    memberDuesMinor: z.number().int().min(0).max(0),
    closureNotes: z.string().trim().min(5).max(1000),
  })
  .strict();

export class SuperadminBranchesOverviewBranchCloseRequestDto {
  @ApiProperty()
  declare branchId: string;
  @ApiProperty()
  declare outstandingBooks: number;
  @ApiProperty()
  declare memberDuesMinor: number;
  @ApiProperty()
  declare closureNotes: string;
}
