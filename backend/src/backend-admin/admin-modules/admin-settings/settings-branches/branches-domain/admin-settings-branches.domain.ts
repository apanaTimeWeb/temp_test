// RESPONSIBILITY: Pure domain model for branch-level operational settings (Rule 89).
export interface AdminSettingsBranchDomain {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly workingHours: string;
  readonly weeklyHoliday: string;
  readonly qrCheckInEnabled: boolean;
  readonly seatAutoReleaseDays: number;
  readonly updatedAt: string;
}
