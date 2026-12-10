// RESPONSIBILITY: Pure domain model for branch-level operational settings (Rule 89).
// FLOW: AdminSettingsBranchesMapper | AdminSettingsBranchesReadRepository | AdminSettingsBranchesWriteRepository -> admin-settings-branches.domain.ts

export interface AdminSettingsBranchDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly managerName: string | null;
  readonly timingLabel: string | null;
  readonly totalCapacity: number;
  readonly status: 'ACTIVE' | 'INACTIVE';
  readonly updatedAt: string;
}
