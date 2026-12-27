// RESPONSIBILITY: Shared local TypeScript types for staff directory service and repositories (Rule 7).
// FLOW: controllers -> service -> read/write/identity repositories -> admin-staff-directory.types.ts

import type {
  AdminStaffAccountStatus,
  AdminStaffBankDetailsDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';

export interface AdminStaffDirectoryActor {
  readonly actorId?: string;
  readonly actorRole?: string;
  readonly ipAddress?: string | null;
}

export interface VerifiedStaffDirectoryActor {
  readonly actorId: string;
  readonly actorRole: string;
  readonly ipAddress?: string | null;
}

export interface CreateStaffInput {
  readonly libraryId: string;
  readonly branchId: string;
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
  readonly bankDetails: AdminStaffBankDetailsDomain | null;
}

export interface UpdateStaffPatchInput {
  readonly branchId?: string;
  readonly name?: string;
  readonly phone?: string;
  readonly roleLabel?: string;
  readonly status?: AdminStaffAccountStatus;
  readonly baseSalaryMinor?: string;
  readonly currency?: string;
  readonly bankDetails?: AdminStaffBankDetailsDomain;
}

export interface ProvisionMasterUserInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly name: string;
  readonly email: string;
  readonly username: string;
  readonly phone: string;
  readonly status: AdminStaffAccountStatus;
  readonly passwordHash: string;
}

export interface ResetStaffPasswordInput {
  readonly libraryId: string;
  readonly id: string;
  readonly branchId?: string;
  readonly passwordHash: string;
  readonly requirePasswordChange: boolean;
}

export interface ResetStaffPasswordResult {
  readonly staffId: string;
  readonly masterUserId: string;
  readonly name: string;
  readonly username: string;
  readonly email: string;
}

export interface DirectoryAuditLogEntry {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceType: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly reason: string;
  readonly ipAddress?: string | null;
  readonly oldValue?: Record<string, unknown> | null;
  readonly newValue?: Record<string, unknown> | null;
}

export interface DirectoryOutboxEventEntry {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}

export interface DirectoryMutationRecordParams {
  readonly libraryId: string;
  readonly actor: VerifiedStaffDirectoryActor;
  readonly eventType: string;
  readonly resourceType: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly reason: string;
  readonly oldValue?: Record<string, unknown> | null;
  readonly newValue?: Record<string, unknown> | null;
  readonly payload: Record<string, unknown>;
}
