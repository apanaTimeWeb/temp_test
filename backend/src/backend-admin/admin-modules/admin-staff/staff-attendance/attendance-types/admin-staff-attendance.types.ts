// RESPONSIBILITY: Shared local TypeScript types for staff attendance service and repositories (Rule 7).
// FLOW: controllers -> service -> read/write repositories -> admin-staff-attendance.types.ts

import type {
  AdminStaffAttendanceStatus,
  AdminStaffLeaveType,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-domain/admin-staff-attendance.domain.js';

export interface AdminStaffAttendanceActor {
  readonly actorId?: string;
  readonly actorRole?: string;
}

export interface VerifiedStaffAttendanceActor {
  readonly actorId: string;
  readonly actorRole: string;
}

export interface UpsertAttendanceInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly staffId: string;
  readonly attendanceDate: string;
  readonly status: AdminStaffAttendanceStatus;
  readonly shiftName: string | null;
  readonly shiftType: string | null;
  readonly shiftTiming: string | null;
  readonly totalHours: string;
  readonly checkInAt: string | null;
  readonly checkOutAt: string | null;
  readonly regularizationNote: string | null;
}

export interface CreateRosterSlotInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly staffId: string;
  readonly shiftType: string;
  readonly timing: string;
  readonly daysActive: readonly string[];
}

export interface CreateLeaveRequestInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly staffId: string;
  readonly fromDate: string;
  readonly toDate: string;
  readonly leaveType: AdminStaffLeaveType;
  readonly daysCount: number;
  readonly reason: string;
}

export interface AttendanceAuditLogEntry {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceType: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly reason: string;
  readonly oldValue?: Record<string, unknown> | null;
  readonly newValue?: Record<string, unknown> | null;
}

export interface AttendanceOutboxEventEntry {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}

export interface AttendanceMutationRecordParams {
  readonly libraryId: string;
  readonly actor: VerifiedStaffAttendanceActor;
  readonly eventType: string;
  readonly resourceType: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly reason: string;
  readonly oldValue?: Record<string, unknown> | null;
  readonly newValue?: Record<string, unknown> | null;
  readonly payload: Record<string, unknown>;
}
