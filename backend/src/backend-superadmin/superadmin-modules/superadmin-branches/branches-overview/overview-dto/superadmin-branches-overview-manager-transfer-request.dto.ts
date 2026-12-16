// RESPONSIBILITY: Request DTO and Zod schema for audited branch manager transfer (Rule 3, Rule 30, Rule 116).
// FLOW: SuperadminBranchesOverviewManagerTransferService -> SuperadminBranchesOverviewManagerTransferRequestDto

import { ApiProperty } from '@nestjs/swagger';

import { z } from 'zod';

export const ManagerTransferRequestSchema = z
  .object({
    branchId: z.string().uuid(),
    newManagerName: z.string().trim().min(2).max(120),
    newManagerEmail: z.string().trim().email().max(254),
    newManagerPhone: z.string().trim().min(10).max(24).optional(),
    reason: z.string().trim().min(5).max(500),
  })
  .strict();

export class SuperadminBranchesOverviewManagerTransferRequestDto {
  @ApiProperty()
  declare branchId: string;
  @ApiProperty()
  declare newManagerName: string;
  @ApiProperty()
  declare newManagerEmail: string;
  @ApiProperty()
  declare newManagerPhone?: string;
  @ApiProperty()
  declare reason: string;
}
