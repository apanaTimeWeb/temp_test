// RESPONSIBILITY: Maps BranchOverviewDomainRecord into canonical API response envelopes (Rule 28 & Rule 94).
// FLOW: SuperadminBranchesOverviewBranchCloseService | SuperadminBranchesOverviewBranchCreateService | SuperadminBranchesOverviewBranchDirectoryQueryService | SuperadminBranchesOverviewManagerTransferService -> superadmin-branches-overview-response.mapper.ts -> mapped output

import type { BranchOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';
import type { StandalonePaginationMeta } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/contracts/core-contracts.stub.js';
import type { SuperadminBranchesOverviewBranchDirectoryResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-branch-directory-response.dto.js';
import type { SuperadminBranchesOverviewCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-command-response.dto.js';

export function mapBranchDirectoryResponse(
  items: readonly BranchOverviewDomainRecord[],
  meta: StandalonePaginationMeta,
  requestId: string,
  statusCode: number = 200,
): SuperadminBranchesOverviewBranchDirectoryResponseDto {
  return Object.freeze({
    success: true as const,
    message: 'OK',
    data: items,
    meta,
    requestId,
    statusCode,
  });
}

export function mapBranchCommandResponse(
  branch: BranchOverviewDomainRecord,
  requestId: string,
  message: string = 'OK',
  statusCode: number = 200,
): SuperadminBranchesOverviewCommandResponseDto {
  return Object.freeze({
    success: true as const,
    message,
    data: branch,
    requestId,
    statusCode,
  });
}
