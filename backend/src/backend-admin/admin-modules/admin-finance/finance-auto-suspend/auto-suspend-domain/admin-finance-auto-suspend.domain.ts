// RESPONSIBILITY: Pure domain model for branch auto-suspend policies (Rule 89).
export interface AdminFinanceAutoSuspendRuleDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly enabled: boolean;
  readonly overdueGraceDays: number;
  readonly maxConsecutiveAbsentDays: number;
  readonly releaseSeatOnSuspend: boolean;
  readonly updatedAt: string;
}
