// RESPONSIBILITY: Response DTOs for branch directory, detail, and command operations (Rule 28, Rule 94).
// FLOW: ResponseMapper -> superadmin-branches-overview-branch-directory-response.dto.ts -> QueryController.

import type { BranchOverviewDomainRecord } from '../overview-types/superadmin-branches-overview-types.ts';
import type { StandalonePaginationMeta } from '../contracts/core-contracts.stub.ts';

export class SuperadminBranchesOverviewBranchDirectoryResponseDto {
  declare success: true;
  declare message: string;
  declare data: readonly BranchOverviewDomainRecord[];
  declare meta: StandalonePaginationMeta;
  declare requestId: string;
  declare statusCode: number;
}
