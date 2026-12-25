// RESPONSIBILITY: Local helper executing atomic PENDING <-> ON_HOLD transitions with audit and outbox (AD-U30-B16).
// FLOW: AdminStaffPayrollService.updatePayrollStatus -> executePayrollStatusToggle -> repositories

import { ADMIN_STAFF_PAYROLL_EVENTS } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-constants/admin-staff-payroll.constants.js';
import {
  AdminStaffPayrollConflictException,
  AdminStaffPayrollNotFoundException,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-exceptions/admin-staff-payroll.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { AdminStaffPayrollDomain } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-domain/admin-staff-payroll.domain.js';
import type { AdminStaffPayrollReadRepository } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-repositories/admin-staff-payroll-read.repository.js';
import type { AdminStaffPayrollWriteRepository } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-repositories/admin-staff-payroll-write.repository.js';
import type {
  PayrollMutationRecordParams,
  VerifiedStaffPayrollActor,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-types/admin-staff-payroll.types.js';

export interface PayrollStatusToggleInput {
  readonly manager: EntityManager;
  readonly libraryId: string;
  readonly payrollId: string;
  readonly targetStatus: 'ON_HOLD' | 'PENDING';
  readonly reason: string | null;
  readonly branchId?: string;
  readonly actor: VerifiedStaffPayrollActor;
  readonly requestId: string;
  readonly readRepository: AdminStaffPayrollReadRepository;
  readonly writeRepository: AdminStaffPayrollWriteRepository;
  readonly recordMutation: (manager: EntityManager, p: PayrollMutationRecordParams) => Promise<void>;
}

/** Validates strictly PENDING <-> ON_HOLD under FOR UPDATE lock, updates row, and emits audit/outbox. */
export async function executePayrollStatusToggle(input: PayrollStatusToggleInput): Promise<AdminStaffPayrollDomain> {
  const existing = await input.readRepository.findPayrollForUpdate(
    input.manager,
    input.libraryId,
    input.payrollId,
    input.branchId,
  );
  if (!existing) throw new AdminStaffPayrollNotFoundException();
  if (existing.status !== 'PENDING' && existing.status !== 'ON_HOLD') {
    throw new AdminStaffPayrollConflictException(`Payroll status is ${existing.status} and cannot transition to ${input.targetStatus}`);
  }
  if (existing.status === input.targetStatus) {
    throw new AdminStaffPayrollConflictException(`Payroll is already in ${input.targetStatus} status`);
  }
  const updated = await input.writeRepository.updateStatus(
    input.manager,
    input.libraryId,
    input.payrollId,
    existing.status,
    input.targetStatus,
    input.branchId,
  );
  if (!updated) throw new AdminStaffPayrollConflictException('Payroll status changed concurrently; please refresh');
  const reasonText = input.reason
    ? `Changed payroll ${updated.id} status ${existing.status} -> ${updated.status}: ${input.reason}`
    : `Changed payroll ${updated.id} status ${existing.status} -> ${updated.status}`;
  await input.recordMutation(input.manager, {
    libraryId: input.libraryId,
    actor: input.actor,
    eventType: ADMIN_STAFF_PAYROLL_EVENTS.UPDATED,
    resourceId: updated.id,
    requestId: input.requestId,
    reason: reasonText,
    oldValue: { status: existing.status, branchId: existing.branch_id, staffId: existing.staff_id ?? updated.staffId, revision: Number(existing.revision ?? 0) },
    newValue: { status: updated.status, branchId: updated.branchId, staffId: updated.staffId, revision: updated.revision, ...(input.reason ? { reason: input.reason } : {}) },
    payload: {
      libraryId: input.libraryId,
      branchId: updated.branchId,
      payrollId: updated.id,
      previousStatus: existing.status,
      status: updated.status,
      ...(input.reason ? { reason: input.reason } : {}),
      actorId: input.actor.actorId,
      requestId: input.requestId,
    },
  });
  return updated;
}
