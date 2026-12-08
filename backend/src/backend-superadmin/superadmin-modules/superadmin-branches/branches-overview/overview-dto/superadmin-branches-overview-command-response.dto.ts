// RESPONSIBILITY: Command response DTO for branch lifecycle mutations (Rule 28 & Rule 116).
// FLOW: CommandController -> superadmin-branches-overview-command-response.dto.ts -> ApiSuccess envelope.

import type { BranchOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';

export class SuperadminBranchesOverviewCommandResponseDto {
  declare success: true;
  declare message: string;
  declare data: BranchOverviewDomainRecord;
  declare requestId: string;
  declare statusCode: number;
}
