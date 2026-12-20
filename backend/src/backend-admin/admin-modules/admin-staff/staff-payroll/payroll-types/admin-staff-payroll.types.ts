// RESPONSIBILITY: Shared local TypeScript types for staff payroll service and repositories (Rule 7).
// FLOW: controllers -> service -> read/write repositories -> admin-staff-payroll.types.ts

export interface AdminStaffPayrollActor {
  readonly actorId?: string;
  readonly actorRole?: string;
}

export interface VerifiedStaffPayrollActor {
  readonly actorId: string;
  readonly actorRole: string;
}

export interface CreatePayrollInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly staffId: string;
  readonly payrollMonth: string;
  readonly grossAmountMinor: string;
  readonly allowancesMinor: string;
  readonly deductionsMinor: string;
  readonly advanceSalaryDeductionMinor: string;
  readonly netAmountMinor: string;
  readonly currency: string;
  readonly attendanceStats: Record<string, number> | null;
}

export interface PayrollAuditLogEntry {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly reason: string;
  readonly oldValue?: Record<string, unknown> | null;
  readonly newValue?: Record<string, unknown> | null;
}

export interface PayrollOutboxEventEntry {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}

export interface PayrollMutationRecordParams {
  readonly libraryId: string;
  readonly actor: VerifiedStaffPayrollActor;
  readonly eventType: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly reason: string;
  readonly oldValue?: Record<string, unknown> | null;
  readonly newValue?: Record<string, unknown> | null;
  readonly payload: Record<string, unknown>;
}
