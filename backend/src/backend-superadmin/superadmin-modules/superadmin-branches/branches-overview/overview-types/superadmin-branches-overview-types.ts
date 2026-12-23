// RESPONSIBILITY: Pure TypeScript contracts for branches-overview (Rule 4).
// FLOW: SuperadminBranchesOverviewBranchCloseService | SuperadminBranchesOverviewBranchCreateRequestDto | SuperadminBranchesOverviewBranchCreateService | SuperadminBranchesOverviewBranchDirectoryQueryService | +9 more -> superadmin-branches-overview-types.ts

export type BranchOperatingStatus = 'active' | 'suspended' | 'deactivated' | 'closed';

export interface BranchOverviewDomainRecord {
  readonly id: string;
  readonly libraryId: string;
  readonly libraryName?: string;
  readonly code: string;
  readonly name: string;
  readonly city: string;
  readonly state?: string;
  readonly address: string;
  readonly pinCode?: string;
  readonly email?: string;
  readonly phone?: string;
  readonly openingDate?: string;
  readonly workingHours?: string;
  readonly weeklyHolidays?: string;
  readonly createdAt?: string;
  readonly capacity: number;
  readonly configuredSeats?: number;
  readonly activeMembers?: number;
  readonly shiftsCount: number;
  readonly managerName: string;
  readonly managerEmail: string;
  readonly managerPhone: string;
  readonly adminName?: string;
  readonly adminEmail?: string;
  readonly status: BranchOperatingStatus;
  readonly allowedModules: Readonly<Record<string, boolean>>;
  readonly outstandingBooks: number;
  readonly memberDuesMinor: string;
  readonly revision: number;
}

export interface BranchAuditLogRecord {
  readonly id: string;
  readonly branchId: string;
  readonly branchCode: string;
  readonly branchName: string;
  readonly action: string;
  readonly performedBy: string;
  readonly timestamp: string;
  readonly details: string;
  readonly reason?: string;
}
