// RESPONSIBILITY: Pure domain model for branch staff & managers.
// FLOW: AdminStaffDirectoryCommandController | AdminStaffDirectoryCreateDto | AdminStaffDirectoryQueryController | AdminStaffDirectoryRepository | +4 more -> admin-staff-directory.domain.ts

export type AdminStaffAccountStatus = 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';

export interface AdminStaffBankDetailsDomain {
  readonly accountNoMasked?: string;
  readonly ifsc?: string;
  readonly bankName?: string;
}

export interface AdminStaffDirectoryDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly branchName: string | null;
  readonly masterUserId: string | null;
  readonly branchManagerAssignmentId: string | null;
  readonly staffCode: string | null;
  readonly name: string;
  readonly username: string;
  readonly email: string;
  readonly phone: string;
  readonly roleLabel: string;
  readonly status: AdminStaffAccountStatus;
  readonly baseSalaryMinor: string;
  readonly currency: string;
  readonly lastActiveAt: string | null;
  readonly bankDetails: AdminStaffBankDetailsDomain | null;
  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}
