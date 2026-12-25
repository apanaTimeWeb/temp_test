// RESPONSIBILITY: Parameterized SQL write repository for manager daily cash settlements, audit logs, and outbox events (Rules 7, 8A.1, 30, 41, 95).
// FLOW: ManagerAccountingDailySettlementService -> ManagerAccountingDailySettlementRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  MANAGER_DAILY_SETTLEMENT_DEFAULT_CURRENCY,
  ManagerDailySettlementStatus,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-constants/manager-accounting-daily-settlement.constants.js';
import {
  ManagerAccountingDailySettlementConflictException,
  ManagerAccountingDailySettlementNotFoundException,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-exceptions/manager-accounting-daily-settlement.exceptions.js';
import { ManagerAccountingDailySettlementRepositoryBase } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-repositories/manager-accounting-daily-settlement-base.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerDailySettlementDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-domain/manager-accounting-daily-settlement.domain.js';
import type { SettleManagerShiftDto } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-dto/manager-accounting-daily-settlement.dto.js';
import type { ManagerDailySettlementPersistResult } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-types/manager-accounting-daily-settlement.types.js';

/**
 * [Scope: TENANT_DB] Transactional write repository for admin_daily_settlements (owner: admin-accounting), audit_logs, and outbox_events.
 */
@Injectable()
export class ManagerAccountingDailySettlementRepository extends ManagerAccountingDailySettlementRepositoryBase {
  /**
   * Persists a shift settlement inside an active transaction using advisory lock, FOR UPDATE, BigInt math, and APPROVED guard.
   */
  async settleShift(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
    actorId: string,
    shiftName: string,
    dto: SettleManagerShiftDto,
  ): Promise<ManagerDailySettlementPersistResult> {
    const settlementDate = dto.settlementDate
      ? dto.settlementDate.slice(0, 10)
      : await this.resolveTenantBusinessDate(manager, libraryId);
    const kpis = await this.getKpis(manager, libraryId, { branchId, date: settlementDate });
    const opening = BigInt(dto.openingCashMinor ?? 0);
    const cashCollected = BigInt(kpis.totalCashCollectedMinor);
    const upiCollected = BigInt(kpis.totalUpiCollectedMinor);
    const expensesPaid = BigInt(kpis.totalExpensesMinor);
    const expectedClosing = opening + cashCollected - expensesPaid;
    const actualHandover = BigInt(dto.actualHandoverCashMinor);
    const diff = actualHandover - expectedClosing;
    const status =
      diff === 0n
        ? ManagerDailySettlementStatus.PENDING_APPROVAL
        : ManagerDailySettlementStatus.DISCREPANCY_FLAGGED;

    await manager.query(
      `SELECT pg_advisory_xact_lock(hashtext($1 || ':' || $2 || ':' || $3 || ':' || LOWER($4)))`,
      [libraryId, branchId, settlementDate, shiftName],
    );

    const existing = (await manager.query(
      `SELECT id::text AS id, status::text AS status
         FROM public.admin_daily_settlements
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
          AND LOWER(shift_name) = LOWER($4) AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, branchId, settlementDate, shiftName],
    )) as Array<{ id: string; status: string }>;

    const current = existing[0];
    if (current && current.status === ManagerDailySettlementStatus.APPROVED) {
      throw new ManagerAccountingDailySettlementConflictException(
        true,
        'Approved daily settlement cannot be overwritten.',
      );
    }

    let id: string;
    if (current) {
      id = current.id;
      await manager.query(
        `UPDATE public.admin_daily_settlements
            SET manager_id = $3::uuid,
                manager_name = COALESCE($4, manager_name),
                opening_cash_minor = $5::bigint,
                cash_collected_minor = $6::bigint,
                upi_collected_minor = $7::bigint,
                expenses_paid_minor = $8::bigint,
                expected_closing_cash_minor = $9::bigint,
                actual_handover_cash_minor = $10::bigint,
                difference_minor = $11::bigint,
                bank_deposit_slip_url = COALESCE($12, bank_deposit_slip_url),
                bank_reference_number = COALESCE($13, bank_reference_number),
                manager_notes = COALESCE($14, manager_notes),
                discrepancy_reason = NULL,
                resolution_action = NULL,
                admin_notes = NULL,
                status = $15::public.admin_daily_settlements_status_enum,
                revision = revision + 1,
                updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $16::uuid
            AND status <> 'APPROVED' AND deleted_at IS NULL`,
        [
          libraryId,
          id,
          actorId,
          dto.managerName?.trim() || null,
          opening.toString(),
          cashCollected.toString(),
          upiCollected.toString(),
          expensesPaid.toString(),
          expectedClosing.toString(),
          actualHandover.toString(),
          diff.toString(),
          dto.bankDepositSlipUrl?.trim() || null,
          dto.bankReferenceNumber?.trim() || null,
          dto.managerNotes?.trim() || null,
          status,
          branchId,
        ],
      );
    } else {
      id = randomUUID();
      await manager.query(
        `INSERT INTO public.admin_daily_settlements (
          id, library_id, branch_id, settlement_date, shift_name, manager_id, manager_name,
          opening_cash_minor, cash_collected_minor, upi_collected_minor, expenses_paid_minor,
          expected_closing_cash_minor, actual_handover_cash_minor, difference_minor, currency,
          bank_deposit_slip_url, bank_reference_number, manager_notes, status, revision
        ) VALUES (
          $1::uuid, $2::uuid, $3::uuid, $4::date, $5, $6::uuid, $7,
          $8::bigint, $9::bigint, $10::bigint, $11::bigint,
          $12::bigint, $13::bigint, $14::bigint, $15,
          $16, $17, $18, $19::public.admin_daily_settlements_status_enum, 0
        )`,
        [
          id,
          libraryId,
          branchId,
          settlementDate,
          shiftName.trim(),
          actorId,
          dto.managerName?.trim() || 'Branch Manager',
          opening.toString(),
          cashCollected.toString(),
          upiCollected.toString(),
          expensesPaid.toString(),
          expectedClosing.toString(),
          actualHandover.toString(),
          diff.toString(),
          MANAGER_DAILY_SETTLEMENT_DEFAULT_CURRENCY,
          dto.bankDepositSlipUrl?.trim() || null,
          dto.bankReferenceNumber?.trim() || null,
          dto.managerNotes?.trim() || null,
          status,
        ],
      );
    }

    const settlement = await this.reloadSettlementOrThrow(manager, libraryId, id, branchId);
    return { settlement, previousStatus: current?.status ?? null, isUpdate: Boolean(current) };
  }

  private async reloadSettlementOrThrow(
    manager: EntityManager,
    libraryId: string,
    id: string,
    branchId: string,
  ): Promise<ManagerDailySettlementDomain> {
    const saved = await this.getSettlementById(manager, libraryId, id, branchId);
    if (!saved) {
      throw new ManagerAccountingDailySettlementNotFoundException(`Settlement ${id} could not be reloaded.`);
    }
    return saved;
  }
}
