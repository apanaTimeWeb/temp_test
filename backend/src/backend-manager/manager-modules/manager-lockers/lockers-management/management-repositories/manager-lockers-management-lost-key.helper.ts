// RESPONSIBILITY: Transactional lost-key helper with occupied/duplicate guards, FIFO deposit lock, balanced ledger & paid_at.
// FLOW: ManagerLockersManagementRepository.reportLostKey -> manager-lockers-management-lost-key.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { MANAGER_LOCKERS_EVENTS } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-constants/manager-lockers-management.constants.js';
import { ManagerLockersManagementConflictException } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-exceptions/manager-lockers-management.exceptions.js';
import { parseSafeLockerMinor } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-mappers/manager-lockers-management.mapper.js';
import { recordLockerAuditAndOutbox } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-repositories/manager-lockers-management-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerLockerActorContext,
  ManagerLockerLostKeyInput,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-types/manager-lockers-management.types.js';

export interface LockedLockerRow {
  id: string;
  branch_id: string;
  status: string;
  allotted_member_id: string | null;
  lost_key_reported?: boolean | null;
}

export async function executeReportLostKeyTx(
  manager: EntityManager,
  libraryId: string,
  lockerId: string,
  locker: LockedLockerRow,
  input: ManagerLockerLostKeyInput,
  actor: ManagerLockerActorContext,
): Promise<void> {
  if (!locker.allotted_member_id) {
    throw new ManagerLockersManagementConflictException('Cannot report a lost key on an unoccupied locker');
  }
  const fineBig = BigInt(input.fineMinor);
  if (locker.lost_key_reported === true) {
    throw new ManagerLockersManagementConflictException('Lost key has already been reported for this locker');
  }

  const outboxEvents: Array<{ eventType: string; aggregateId: string; payload: Record<string, unknown> }> = [
    { eventType: MANAGER_LOCKERS_EVENTS.UPDATED, aggregateId: lockerId, payload: { branchId: locker.branch_id, lostKeyReported: true, vacateNow: input.vacateNow, fineMinor: input.fineMinor } },
  ];

  await manager.query(
    input.vacateNow
      ? `UPDATE public.admin_lockers
            SET lost_key_reported = false, lost_key_fine_minor = 0,
                status = 'MAINTENANCE'::public.admin_lockers_status_enum,
                allotted_member_id = NULL, allotted_by_staff_id = NULL, allotted_by_manager = NULL,
                allotted_date = NULL, expiry_date = NULL, seat_number = NULL,
                revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`
      : `UPDATE public.admin_lockers
            SET lost_key_reported = true, lost_key_fine_minor = $3::bigint,
                revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $4::uuid AND deleted_at IS NULL`,
    input.vacateNow
      ? [libraryId, locker.branch_id, lockerId]
      : [libraryId, locker.branch_id, fineBig.toString(), lockerId],
  );

  if (input.vacateNow) {
    await manager.query(
      `UPDATE public.admin_members SET locker_id = NULL, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND locker_id = $4::uuid AND deleted_at IS NULL`,
      [libraryId, locker.branch_id, locker.allotted_member_id, lockerId],
    );
  }

  const memCurRows = (await manager.query(
    `SELECT currency FROM public.admin_members WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId, locker.branch_id, locker.allotted_member_id],
  )) as Array<{ currency?: string | null }>;
  let depositCurrency = (memCurRows[0]?.currency || 'INR').toUpperCase();
  if (input.deductFromDeposit && fineBig > 0n) {
    // FIFO deterministic lock on oldest HELD deposit.
    const deps = (await manager.query(
      `SELECT id, currency, deposit_amount_minor::bigint::text AS dep_text, deduction_amount_minor::bigint::text AS ded_text
         FROM public.admin_security_deposits
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND status = 'HELD'::public.admin_security_deposits_status_enum AND deleted_at IS NULL
        ORDER BY created_at ASC, id ASC
        LIMIT 1 FOR UPDATE`,
      [libraryId, locker.branch_id, locker.allotted_member_id],
    )) as Array<{ id: string; currency?: string | null; dep_text: string; ded_text: string }>;
    if (!deps[0]) throw new ManagerLockersManagementConflictException('No HELD security deposit found for member');
    const openRef = (await manager.query(
      `SELECT id FROM public.admin_refunds WHERE library_id = $1::uuid AND security_deposit_id = $2::uuid AND status::text IN ('PENDING','REQUESTED','APPROVED') AND deleted_at IS NULL LIMIT 1`,
      [libraryId, deps[0].id],
    )) as Array<{ id: string }>;
    if (openRef.length > 0) throw new ManagerLockersManagementConflictException('An open refund request exists for this deposit.');
    const lockedDay = (await manager.query(
      `SELECT id FROM public.admin_daily_settlements WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
      [libraryId, locker.branch_id, input.businessDate],
    )) as Array<{ id: string }>;
    if (lockedDay.length > 0) throw new ManagerLockersManagementConflictException('Daily settlement for this date is APPROVED and locked.');

    const nextDepositCur = (deps[0].currency || 'INR').toUpperCase();
    if (memCurRows[0]?.currency && memCurRows[0].currency.toUpperCase() !== nextDepositCur) {
      throw new ManagerLockersManagementConflictException('Member currency does not match security deposit currency');
    }
    depositCurrency = nextDepositCur;
    const depBig = parseSafeLockerMinor(deps[0].dep_text, 'deposit_amount_minor');
    const prevDed = parseSafeLockerMinor(deps[0].ded_text, 'deduction_amount_minor');
    const availableDep = depBig > prevDed ? depBig - prevDed : 0n;
    // OPS-01: Cap deposit deduction at available balance so fines exceeding deposit do not 400-crash; remainder posts as PENDING fine.
    const deductedFromDeposit = fineBig > availableDep ? availableDep : fineBig;
    const unpaidFineRemainder = fineBig - deductedFromDeposit;
    const nextDed = prevDed + deductedFromDeposit;

    const nextDepStatus = nextDed >= depBig ? 'FORFEITED' : 'HELD';
    if (deductedFromDeposit > 0n) {
      await manager.query(
        `UPDATE public.admin_security_deposits
            SET deduction_amount_minor = $3::bigint, deduction_reason = $4,
                status = $5::public.admin_security_deposits_status_enum, revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $6::uuid AND deleted_at IS NULL`,
        [libraryId, locker.branch_id, nextDed.toString(), (input.notes ?? 'Lost locker key fine').slice(0, 255), nextDepStatus, deps[0].id],
      );

      // Balanced double-entry ledger posted for the exact deposit deduction delta.
      const journalId = randomUUID();
      await manager.query(
        `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $7::uuid, 'SECURITY_DEPOSIT', $8::uuid, $9::date, $3::uuid, 'SECURITY_DEPOSIT_LIABILITY', 'DEBIT', $4::bigint, $5),
                ($6::uuid, $2::uuid, $7::uuid, 'SECURITY_DEPOSIT', $8::uuid, $9::date, $3::uuid, 'LOST_KEY_INCOME', 'CREDIT', $4::bigint, $5)`,
        [randomUUID(), libraryId, journalId, deductedFromDeposit.toString(), depositCurrency, randomUUID(), locker.branch_id, deps[0].id, input.businessDate],
      );
    }

    if (deductedFromDeposit > 0n && nextDepStatus === 'FORFEITED') {
      outboxEvents.push({
        eventType: MANAGER_LOCKERS_EVENTS.DEPOSIT_SETTLED,
        aggregateId: deps[0].id,
        payload: { memberId: locker.allotted_member_id, branchId: locker.branch_id, outcome: 'FORFEITED' },
      });
    }

    if (fineBig > 0n) {
      const resolvedFineStatus = unpaidFineRemainder === 0n ? 'PAID' : deductedFromDeposit > 0n ? 'PARTIAL' : 'PENDING';
      await manager.query(
        resolvedFineStatus === 'PAID'
          ? `INSERT INTO public.manager_fines (id, library_id, branch_id, member_id, fine_type, amount_minor, waived_minor, paid_minor, currency, days_overdue, due_date, status, paid_at)
             VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'LOST_KEY'::public.manager_fines_fine_type_enum, $5::bigint, 0, $9::bigint, $8, 0, $6::date, $7::public.manager_fines_status_enum, NOW())`
          : `INSERT INTO public.manager_fines (id, library_id, branch_id, member_id, fine_type, amount_minor, waived_minor, paid_minor, currency, days_overdue, due_date, status, paid_at)
             VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'LOST_KEY'::public.manager_fines_fine_type_enum, $5::bigint, 0, $9::bigint, $8, 0, $6::date, $7::public.manager_fines_status_enum, NULL)`,
        [randomUUID(), libraryId, locker.branch_id, locker.allotted_member_id, fineBig.toString(), input.businessDate, resolvedFineStatus, depositCurrency, deductedFromDeposit.toString()],
      );
    }
  } else if (fineBig > 0n) {
    await manager.query(
      `INSERT INTO public.manager_fines (id, library_id, branch_id, member_id, fine_type, amount_minor, waived_minor, paid_minor, currency, days_overdue, due_date, status, paid_at)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'LOST_KEY'::public.manager_fines_fine_type_enum, $5::bigint, 0, 0, $7, 0, $6::date, 'PENDING'::public.manager_fines_status_enum, NULL)`,
      [randomUUID(), libraryId, locker.branch_id, locker.allotted_member_id, fineBig.toString(), input.businessDate, depositCurrency],
    );
  }

  await recordLockerAuditAndOutbox(manager, {
    actor, libraryId, resourceId: lockerId, operation: 'LOCKER_LOST_KEY_REPORTED',
    detail: `Lost key reported (fine=${input.fineMinor}, vacate=${input.vacateNow})`,
    oldValue: { status: locker.status, lostKeyReported: Boolean(locker.lost_key_reported) },
    newValue: { lostKeyReported: !input.vacateNow, fineMinor: input.fineMinor, deductFromDeposit: input.deductFromDeposit, vacateNow: input.vacateNow },
    outboxEvents,
  });
}
