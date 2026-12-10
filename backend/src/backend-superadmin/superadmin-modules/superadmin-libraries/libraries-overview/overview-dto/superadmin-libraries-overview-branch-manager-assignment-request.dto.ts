// RESPONSIBILITY: Request DTO for assigning a branch manager to a library branch (Rule 3 & Rule 116).
// FLOW: controllers/services -> SuperadminLibrariesOverviewBranchManagerAssignmentRequestDto

import { ApiProperty } from '@nestjs/swagger';

import { z } from 'zod';

export const BranchManagerAssignmentRequestSchema = z
  .object({
    branchId: z.string().uuid(),
    managerUserId: z.string().uuid(),
  })
  .strict();

/**
 * Strongly-typed request DTO for assigning a branch manager.
 */
export class SuperadminLibrariesOverviewBranchManagerAssignmentRequestDto {
  @ApiProperty()
  declare branchId: string;
  @ApiProperty()
  declare managerUserId: string;
}
