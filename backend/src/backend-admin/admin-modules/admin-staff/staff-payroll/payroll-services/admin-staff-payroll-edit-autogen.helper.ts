// RESPONSIBILITY: Concern-split helper for editing PENDING payroll rows and idempotent monthly draft auto-generation.
// FLOW: AdminStaffPayrollService -> executePayrollEdit / executePayrollAutoGenerate -> repositories

import { ADMIN_STAFF_PAYROLL_DEFAULT_CURRENCY, ADMIN_STAFF_PAYROLL_EVENTS } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-constants/admin-staff-payroll.constants.js';
import {
  AdminStaffPayrollConflictException,
  AdminStaffPayrollNotFoundException,
  AdminStaffPayrollValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-exceptions/admin-staff-payroll.exceptions.js';
import { queryPayrollStaffOptions } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-repositories/admin-staff-payroll-options.repository.js';

import type { EntityManager } from 'typeorm';
import type { AdminStaffPayrollDomain } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-domain/admin-staff-payroll.domain.js';
import type { AdminStaffPayrollReadRepository } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-repositories/admin-staff-payroll-read.repository.js';
import type { AdminStaffPayrollWriteRepository } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-repositories/admin-staff-payroll-write.repository.js';
import type {
  PayrollMutationRecordParams,
  VerifiedStaffPayrollActor,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-types/admin-staff-payroll.types.js';

export interface PayrollEditInput {
  readonly manager: EntityManager;
  readonly libraryId: string;
  readonly payrollId: string;
  readonly branchId?: string;
  readonly grossAmountMinor?: string;
  readonly allowancesMinor?: string;
  readonly deductionsMinor?: string;
  readonly advanceSalaryDeductionMinor?: string;
  readonly actor: VerifiedStaffPayrollActor;
  readonly requestId: string;
  readonly readRepository: AdminStaffPayrollReadRepository;
  readonly writeRepository: AdminStaffPayrollWriteRepository;
  readonly recordMutation: (manager: EntityManager, p: PayrollMutationRecordParams) => Promise<void>;
}

export interface PayrollAutoGenerateResult {
  readonly payrollMonth: string;
  readonly generatedCount: number;
  readonly skippedCount: number;
  readonly items: AdminStaffPayrollDomain[];
}

export interface PayrollAutoGenerateInput {
  readonly manager: EntityManager;
  readonly libraryId: string;
  readonly payrollMonth: string;
  readonly branchId?: string;
  readonly actor: VerifiedStaffPayrollActor;
  readonly requestId: string;
  readonly readRepository: AdminStaffPayrollReadRepository;
  readonly writeRepository: AdminStaffPayrollWriteRepository;
  readonly recordMutation: (manager: EntityManager, p: PayrollMutationRecordParams) => Promise<void>;
}

/** Edits monetary components on a PENDING-only payroll row using BigInt net calculation under FOR UPDATE lock. */
export async function executePayrollEdit(input: PayrollEditInput): Promise<AdminStaffPayrollDomain> {
  const existing = await input.readRepository.findPayrollForUpdate(
    input.manager,
    input.libraryId,
    input.payrollId,
    input.branchId,
  );
  if (!existing) throw new AdminStaffPayrollNotFoundException();
  if (existing.status !== 'PENDING') {
    throw new AdminStaffPayrollConflictException(`Only PENDING payroll entries can be edited (current status: ${existing.status})`);
  }
  const gross = BigInt(input.grossAmountMinor ?? existing.gross_amount_minor ?? '0');
  const allowances = BigInt(input.allowancesMinor ?? existing.allowances_minor ?? '0');
  const deductions = BigInt(input.deductionsMinor ?? existing.deductions_minor ?? '0');
  const advance = BigInt(input.advanceSalaryDeductionMinor ?? existing.advance_salary_deduction_minor ?? '0');
  const net = gross + allowances - deductions - advance;
  if (net < 0n) {
    throw new AdminStaffPayrollValidationException('Net payable salary cannot be negative', {
      netAmountMinor: ['netAmountMinor cannot be negative'],
    });
  }
  const updated = await input.writeRepository.updatePendingAmounts(
    input.manager,
    input.libraryId,
    input.payrollId,
    {
      grossAmountMinor: gross.toString(),
      allowancesMinor: allowances.toString(),
      deductionsMinor: deductions.toString(),
      advanceSalaryDeductionMinor: advance.toString(),
      netAmountMinor: net.toString(),
    },
    input.branchId,
  );
  if (!updated) throw new AdminStaffPayrollConflictException('Payroll status changed concurrently; please refresh');
  await input.recordMutation(input.manager, {
    libraryId: input.libraryId,
    actor: input.actor,
    eventType: ADMIN_STAFF_PAYROLL_EVENTS.UPDATED,
    resourceId: updated.id,
    requestId: input.requestId,
    reason: `Updated PENDING payroll ${updated.id} (net=${updated.netAmountMinor} ${updated.currency})`,
    oldValue: {
      grossAmountMinor: existing.gross_amount_minor ?? '0',
      allowancesMinor: existing.allowances_minor ?? '0',
      deductionsMinor: existing.deductions_minor ?? '0',
      advanceSalaryDeductionMinor: existing.advance_salary_deduction_minor ?? '0',
      netAmountMinor: existing.net_amount_minor,
    },
    newValue: {
      grossAmountMinor: updated.grossAmountMinor,
      allowancesMinor: updated.allowancesMinor,
      deductionsMinor: updated.deductionsMinor,
      advanceSalaryDeductionMinor: updated.advanceSalaryDeductionMinor,
      netAmountMinor: updated.netAmountMinor,
    },
    payload: {
      libraryId: input.libraryId,
      branchId: updated.branchId,
      payrollId: updated.id,
      netAmountMinor: updated.netAmountMinor,
      currency: updated.currency,
      actorId: input.actor.actorId,
      requestId: input.requestId,
    },
  });
  return updated;
}

/** Computes active calendar days and prorated base salary (BigInt minor units) for join/exit dates inside payrollMonth (FIN-08). */
function computeProratedBaseMinor(
  baseMinor: bigint,
  payrollMonth: string,
  joiningDate?: string | null,
  exitDate?: string | null,
): { readonly activeDays: number; readonly daysInMonth: number; readonly proratedMinor: bigint } {
  const match = /^(\d{4})-(\d{2})$/.exec(payrollMonth.trim());
  if (!match) return { activeDays: 30, daysInMonth: 30, proratedMinor: baseMinor };
  const year = Number(match[1]);
  const month = Number(match[2]);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const monthStart = `${match[1]}-${match[2]}-01`;
  const monthEnd = `${match[1]}-${match[2]}-${String(daysInMonth).padStart(2, '0')}`;
  const effectiveStart = joiningDate && joiningDate > monthStart ? joiningDate : monthStart;
  const effectiveEnd = exitDate && exitDate < monthEnd ? exitDate : monthEnd;
  if (effectiveStart > monthEnd || effectiveEnd < monthStart || effectiveEnd < effectiveStart) {
    return { activeDays: 0, daysInMonth, proratedMinor: 0n };
  }
  const startMs = Date.parse(`${effectiveStart}T00:00:00Z`);
  const endMs = Date.parse(`${effectiveEnd}T00:00:00Z`);
  const activeDays = Math.min(daysInMonth, Math.max(0, Math.floor((endMs - startMs) / 86_400_000) + 1));
  if (activeDays === daysInMonth) return { activeDays, daysInMonth, proratedMinor: baseMinor };
  const proratedMinor = (baseMinor * BigInt(activeDays) + BigInt(Math.floor(daysInMonth / 2))) / BigInt(daysInMonth);
  return { activeDays, daysInMonth, proratedMinor };
}

/** Idempotently generates PENDING draft payrolls for all active staff missing an entry in payrollMonth. */
export async function executePayrollAutoGenerate(input: PayrollAutoGenerateInput): Promise<PayrollAutoGenerateResult> {
  await input.manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
    `payroll_autogen:${input.libraryId}:${input.branchId ?? 'all'}:${input.payrollMonth}`,
  ]);
  const activeStaff = await queryPayrollStaffOptions(input.manager, input.libraryId, input.branchId);
  const items: AdminStaffPayrollDomain[] = [];
  let skippedCount = 0;

  for (const staff of activeStaff) {
    const exists = await input.readRepository.hasDuplicatePayroll(input.manager, input.libraryId, staff.id, input.payrollMonth);
    if (exists) {
      skippedCount += 1;
      continue;
    }
    const baseMinor = BigInt(staff.baseSalaryMinor || '0');
    const safeBase = baseMinor > 0n ? baseMinor : 0n;
    const proration = computeProratedBaseMinor(safeBase, input.payrollMonth, staff.joiningDate, staff.exitDate);
    if (proration.activeDays === 0) {
      skippedCount += 1;
      continue;
    }
    const attSummary = typeof input.readRepository.getAttendancePayrollSummary === 'function'
      ? await input.readRepository.getAttendancePayrollSummary(input.manager, input.libraryId, staff.branchId, staff.id, input.payrollMonth, proration.proratedMinor)
      : null;
    const lopMinor = attSummary && /^\d+$/.test(attSummary.suggestedLopMinor) ? BigInt(attSummary.suggestedLopMinor) : 0n;
    const clampedLop = lopMinor > proration.proratedMinor ? proration.proratedMinor : lopMinor;
    const netMinor = proration.proratedMinor - clampedLop;
    const attendanceStats: Record<string, number> | null = attSummary
      ? {
          totalWorkingDays: proration.activeDays < proration.daysInMonth ? proration.activeDays : attSummary.calendarDaysInMonth,
          presentDays: attSummary.presentDays + attSummary.lateDays,
          absentDays: attSummary.absentDays,
          leavesTaken: attSummary.unpaidLeaveDays + attSummary.approvedPaidLeaveDays,
        }
      : proration.activeDays < proration.daysInMonth
        ? { totalWorkingDays: proration.daysInMonth, presentDays: proration.activeDays }
        : null;
    const created = await input.writeRepository.createPayroll(input.manager, {
      libraryId: input.libraryId,
      branchId: staff.branchId,
      staffId: staff.id,
      payrollMonth: input.payrollMonth,
      grossAmountMinor: proration.proratedMinor.toString(),
      allowancesMinor: '0',
      deductionsMinor: clampedLop.toString(),
      advanceSalaryDeductionMinor: '0',
      netAmountMinor: netMinor.toString(),
      currency: staff.currency || ADMIN_STAFF_PAYROLL_DEFAULT_CURRENCY,
      createdBy: input.actor.actorId,
      attendanceStats,
    });
    items.push(created);
  }

  await input.recordMutation(input.manager, {
    libraryId: input.libraryId,
    actor: input.actor,
    eventType: ADMIN_STAFF_PAYROLL_EVENTS.AUTO_GENERATED,
    resourceId: items[0]?.id ?? input.libraryId,
    requestId: input.requestId,
    reason: `Auto-generated ${items.length} payroll draft(s) for ${input.payrollMonth} (skipped ${skippedCount})`,
    newValue: {
      payrollMonth: input.payrollMonth,
      branchId: input.branchId ?? null,
      generatedCount: items.length,
      skippedCount,
    },
    payload: {
      libraryId: input.libraryId,
      branchId: input.branchId ?? null,
      payrollMonth: input.payrollMonth,
      generatedCount: items.length,
      skippedCount,
      actorId: input.actor.actorId,
      requestId: input.requestId,
    },
  });

  return {
    payrollMonth: input.payrollMonth,
    generatedCount: items.length,
    skippedCount,
    items,
  };
}
