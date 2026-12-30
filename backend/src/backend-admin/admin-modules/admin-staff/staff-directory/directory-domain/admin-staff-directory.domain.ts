// RESPONSIBILITY: Pure domain model for branch staff & managers.
// FLOW: AdminStaffDirectoryCommandController | AdminStaffDirectoryCreateDto | AdminStaffDirectoryQueryController | AdminStaffDirectoryRepository | +4 more -> admin-staff-directory.domain.ts

export type AdminStaffAccountStatus = 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';

export interface AdminStaffBankDetailsDomain {
  readonly accountNoMasked?: string;
  readonly ifsc?: string;
  readonly bankName?: string;
  readonly upiId?: string;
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
  readonly photoUrl?: string | null;
  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface AdminStaffSessionDomain {
  readonly id: string;
  readonly staffId: string;
  readonly managerName: string;
  readonly operatingSystem: string;
  readonly ipAddress: string;
  readonly location: string;
  readonly status: string;
  readonly lastSeenAt: string;
}

export interface AdminStaffLoginHistoryDomain {
  readonly id: string;
  readonly staffId: string;
  readonly managerName: string;
  readonly occurredAt: string;
  readonly status: string;
  readonly failureReason: string | null;
  readonly ipAddress: string;
  readonly device: string;
  readonly location?: string;
}

export interface AdminStaffActivityDomain {
  readonly id: string;
  readonly staffId: string | null;
  readonly actorName: string;
  readonly operation: string;
  readonly outcome: string;
  readonly resourceType: string | null;
  readonly resourceId: string | null;
  readonly detail: string | null;
  readonly occurredAt: string;
}
