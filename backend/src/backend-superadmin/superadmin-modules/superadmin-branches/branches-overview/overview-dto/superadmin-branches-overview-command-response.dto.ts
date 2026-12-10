// RESPONSIBILITY: Command response DTO for branch lifecycle mutations (Rule 28 & Rule 116).
// FLOW: SuperadminBranchesOverviewBranchCloseService | SuperadminBranchesOverviewBranchCreateService | SuperadminBranchesOverviewCommandController | SuperadminBranchesOverviewManagerTransferService | +1 more -> SuperadminBranchesOverviewCommandResponseDto

import { ApiProperty } from '@nestjs/swagger';

import type { BranchOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';

export class SuperadminBranchesOverviewCommandResponseDto {
  @ApiProperty()
  declare success: true;
  @ApiProperty()
  declare message: string;
  @ApiProperty()
  declare data: BranchOverviewDomainRecord;
  @ApiProperty()
  declare requestId: string;
  @ApiProperty()
  declare statusCode: number;
}
