import { ApiProperty } from '@nestjs/swagger';
// RESPONSIBILITY: Response DTOs for branch directory, detail, and command operations (Rule 28, Rule 94).
// FLOW: ResponseMapper -> superadmin-branches-overview-branch-directory-response.dto.ts -> QueryController.

import type { BranchOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';
import type { StandalonePaginationMeta } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/contracts/core-contracts.stub.js';

export class SuperadminBranchesOverviewBranchDirectoryResponseDto {
  @ApiProperty()
  declare success: true;
  @ApiProperty()
  declare message: string;
  @ApiProperty()
  declare data: readonly BranchOverviewDomainRecord[];
  @ApiProperty()
  declare meta: StandalonePaginationMeta;
  @ApiProperty()
  declare requestId: string;
  @ApiProperty()
  declare statusCode: number;
}
