// RESPONSIBILITY: Define TypeScript contracts for Superadmin Branch Management (Module 03).
export type BranchOperatingStatus = 'active' | 'suspended' | 'deactivated' | 'closed';

export interface SuperadminBranchRecord {
  id: string;
  code: string; // Unique branch code across platform (e.g. BR-DEL-01)
  name: string;
  libraryId: string; // Tenant isolation key
  libraryName: string;
  city: string;
  state: string;
  address: string;
  pinCode: string;
  phone: string;
  email: string;
  managerName: string;
  managerEmail: string;
  managerPhone: string;
  adminName: string;
  adminEmail: string;
  openingDate: string;
  workingHours: string;
  weeklyHolidays: string;
  capacity: number; // Max seat capacity
  configuredSeats?: number; // Real configured admin_seats rows
  activeMembers: number;
  physicalBooks: number; // Branch-specific physical copies
  outstandingBooks: number; // For pre-flight close check
  memberDues: number; // For pre-flight close check (INR)
  currency?: string;
  memberDuesMinor?: string; // Exact minor-unit paise from DB
  cashBalance: number; // Branch cash/financial register (INR)
  plan: string;
  status: BranchOperatingStatus;
  allowedModules: Record<string, boolean>;
  createdAt: string;
  revision?: number;
  lastAuditAction?: string;
  isArchived?: boolean;
}

export interface BranchAuditLog {
  id: string;
  branchId: string;
  branchCode: string;
  branchName: string;
  action: 'CREATE' | 'EDIT' | 'ACTIVATE' | 'SUSPEND' | 'DEACTIVATE' | 'CLOSE' | 'RESTORE' | 'TRANSFER_MANAGER' | 'CHANGE_ADMIN' | 'CHANGE_PLAN';
  performedBy: string;
  timestamp: string;
  details: string;
  reason?: string;
}

export type SuperadminBranchAuditLog = BranchAuditLog;

export interface BranchReportStats {
  monthlyRevenue: number;
  occupancyRate: number; // percentage
  activeAdmissions: number;
  booksIssuedThisMonth: number;
  seatsUtilized: number;
}

export interface SuperadminBranchModulePreviewItem {
  readonly moduleId: string;
  readonly name: string;
  readonly domain: string;
  readonly isCore: boolean;
}

export interface SuperadminBranchPortalPreview {
  readonly enabled: readonly SuperadminBranchModulePreviewItem[];
  readonly locked: readonly SuperadminBranchModulePreviewItem[];
}

export interface SuperadminLibraryOption {
  id: string;
  name: string;
  plan?: string;
  planName?: string;
  planTier?: 'Starter' | 'Professional' | 'Enterprise' | 'Custom';
  planActive?: boolean;
  subscriptionStatus?: string;
  maxBranchesAllowed: number;
  branchLimit?: number | null;
  seatLimit?: number | null;
  lockerLimit?: number | null;
  currentBranchCount: number;
  usedSeats?: number;
  usedLockers?: number;
  adminModules?: SuperadminBranchPortalPreview;
  managerModules?: SuperadminBranchPortalPreview;
}
