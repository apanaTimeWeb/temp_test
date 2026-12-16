// RESPONSIBILITY: Isolated types for admin branch settings.
// FLOW: AdminSettingsBranchesWriteRepository -> admin-settings-branches.types.ts

export interface UpsertBranchSettingInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly managerName: string | null;
  readonly timingLabel: string | null;
  readonly totalCapacity: number | null;
  readonly status: 'ACTIVE' | 'INACTIVE' | null;
  readonly phone?: string | null;
  readonly email?: string | null;
  readonly address?: string | null;
}
