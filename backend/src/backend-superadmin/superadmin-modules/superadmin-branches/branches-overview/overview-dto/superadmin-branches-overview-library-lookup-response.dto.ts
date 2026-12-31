// RESPONSIBILITY: Response DTO contract for branches-overview library tenant lookup endpoint.
// FLOW: SuperadminBranchesOverviewLibraryLookupQueryService -> SuperadminBranchesOverviewQueryController

export interface BranchLookupModulePreviewItemDto {
  readonly moduleId: string;
  readonly name: string;
  readonly domain: string;
  readonly isCore: boolean;
}

export interface SuperadminBranchesOverviewLibraryLookupItemDto {
  readonly id: string;
  readonly name: string;
  readonly plan: string;
  readonly planName: string;
  readonly planTier: 'Starter' | 'Professional' | 'Enterprise' | 'Custom';
  readonly planActive?: boolean;
  readonly subscriptionStatus: string;
  readonly maxBranchesAllowed: number;
  readonly branchLimit: number | null;
  readonly seatLimit: number | null;
  readonly lockerLimit: number | null;
  readonly currentBranchCount: number;
  readonly usedSeats: number;
  readonly usedLockers: number;
  readonly adminModules: Readonly<{
    readonly enabled: readonly BranchLookupModulePreviewItemDto[];
    readonly locked: readonly BranchLookupModulePreviewItemDto[];
  }>;
  readonly managerModules: Readonly<{
    readonly enabled: readonly BranchLookupModulePreviewItemDto[];
    readonly locked: readonly BranchLookupModulePreviewItemDto[];
  }>;
}

export interface SuperadminBranchesOverviewLibraryLookupResponseDto {
  readonly success: true;
  readonly message: string;
  readonly data: readonly SuperadminBranchesOverviewLibraryLookupItemDto[];
  readonly requestId: string;
  readonly statusCode: number;
}
