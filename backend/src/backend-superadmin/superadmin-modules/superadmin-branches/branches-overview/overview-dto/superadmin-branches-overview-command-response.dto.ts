// RESPONSIBILITY: Command response DTO for branch lifecycle mutations (Rule 28 & Rule 116).
// FLOW: CommandController -> superadmin-branches-overview-command-response.dto.ts -> ApiSuccess envelope.

import type { BranchOverviewDomainRecord } from '../overview-types/superadmin-branches-overview-types.ts';

export class SuperadminBranchesOverviewCommandResponseDto {
  declare success: true;
  declare message: string;
  declare data: BranchOverviewDomainRecord;
  declare requestId: string;
  declare statusCode: number;
}
