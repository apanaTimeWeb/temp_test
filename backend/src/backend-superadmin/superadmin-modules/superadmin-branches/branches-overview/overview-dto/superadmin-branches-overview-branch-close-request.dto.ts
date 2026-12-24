// RESPONSIBILITY: Request DTO and Zod schema for safe branch closure (Rule 3 & Rule 116).
// FLOW: SuperadminBranchesOverviewBranchCloseService -> SuperadminBranchesOverviewBranchCloseRequestDto

import { ApiProperty } from '@nestjs/swagger';

import { z } from 'zod';

export const BranchCloseRequestSchema = z
  .object({
    branchId: z.string().uuid(),
    outstandingBooks: z.number().int().min(0),
    memberDuesMinor: z.number().int().min(0),
    closureNotes: z.string().trim().min(5).max(1000),
    forceOverride: z.boolean().optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (!data.forceOverride && data.outstandingBooks > 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['outstandingBooks'], message: 'Outstanding books must be 0 without override.' });
    }
    if (!data.forceOverride && data.memberDuesMinor > 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['memberDuesMinor'], message: 'Member dues must be 0 without override.' });
    }
  });

export class SuperadminBranchesOverviewBranchCloseRequestDto {
  @ApiProperty()
  declare branchId: string;
  @ApiProperty()
  declare outstandingBooks: number;
  @ApiProperty()
  declare memberDuesMinor: number;
  @ApiProperty()
  declare closureNotes: string;
  @ApiProperty({ required: false })
  declare forceOverride?: boolean;
}
