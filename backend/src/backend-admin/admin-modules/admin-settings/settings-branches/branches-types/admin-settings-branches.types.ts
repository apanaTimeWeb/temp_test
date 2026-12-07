// RESPONSIBILITY: Isolated types for admin branch settings.
export interface UpsertBranchSettingInput {
  readonly gymId: string;
  readonly branchId: string;
  readonly workingHours: string;
  readonly weeklyHoliday: string;
  readonly qrCheckInEnabled: boolean;
  readonly seatAutoReleaseDays: number;
}
