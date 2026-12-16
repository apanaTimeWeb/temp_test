// RESPONSIBILITY: Response DTO contract for branches-overview library tenant lookup endpoint.
// FLOW: SuperadminBranchesOverviewLibraryLookupQueryService -> SuperadminBranchesOverviewQueryController

export interface SuperadminBranchesOverviewLibraryLookupItemDto {
  readonly id: string;
  readonly name: string;
  readonly plan: string;
  readonly maxBranchesAllowed: number;
  readonly currentBranchCount: number;
}

export interface SuperadminBranchesOverviewLibraryLookupResponseDto {
  readonly success: true;
  readonly message: string;
  readonly data: readonly SuperadminBranchesOverviewLibraryLookupItemDto[];
  readonly requestId: string;
  readonly statusCode: number;
}
