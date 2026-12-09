// RESPONSIBILITY: Isolated types for admin branch settings.
export interface UpsertBranchSettingInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly managerName: string | null;
  readonly timingLabel: string | null;
  readonly totalCapacity: number;
  readonly status: 'ACTIVE' | 'INACTIVE';
}
