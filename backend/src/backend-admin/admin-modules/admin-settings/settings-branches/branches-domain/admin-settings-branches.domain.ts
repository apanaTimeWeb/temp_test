// RESPONSIBILITY: Pure domain model for branch-level operational settings (Rule 89).
// FLOW: AdminSettingsBranchesMapper | AdminSettingsBranchesReadRepository | AdminSettingsBranchesWriteRepository -> admin-settings-branches.domain.ts

export interface AdminSettingsBranchDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly name?: string;
  readonly code?: string;
  readonly city?: string | null;
  readonly address?: string | null;
  readonly phone?: string | null;
  readonly email?: string | null;
  readonly manager?: string;
  readonly timing?: string;
  readonly managerName: string | null;
  readonly timingLabel: string | null;
  readonly totalCapacity: number;
  readonly activeSeatCount?: number;
  readonly lockerCapacity?: number;
  readonly activeLockerCount?: number;
  readonly status: 'ACTIVE' | 'INACTIVE';
  readonly updatedAt: string;
}
