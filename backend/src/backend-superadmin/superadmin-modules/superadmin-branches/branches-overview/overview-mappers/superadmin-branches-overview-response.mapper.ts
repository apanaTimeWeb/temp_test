// RESPONSIBILITY: Maps BranchOverviewDomainRecord into canonical API response envelopes (Rule 28 & Rule 94).
// FLOW: Query/CommandService -> superadmin-branches-overview-response.mapper.ts -> ApiSuccess envelope.

import type { BranchOverviewDomainRecord } from '../overview-types/superadmin-branches-overview-types.ts';
import type { StandalonePaginationMeta } from '../contracts/core-contracts.stub.ts';
import type { SuperadminBranchesOverviewBranchDirectoryResponseDto } from '../overview-dto/superadmin-branches-overview-branch-directory-response.dto.ts';
import type { SuperadminBranchesOverviewCommandResponseDto } from '../overview-dto/superadmin-branches-overview-command-response.dto.ts';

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
