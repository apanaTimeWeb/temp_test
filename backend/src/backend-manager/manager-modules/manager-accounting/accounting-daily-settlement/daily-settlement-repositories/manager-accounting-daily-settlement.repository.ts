// RESPONSIBILITY: Parameterized SQL write repository for manager daily cash settlements (advisory lock before KPI read, shift delta, retained float, audit preservation).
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

const clampNonNeg = (v: bigint): bigint => (v < 0n ? 0n : v);

/**
 * [Scope: TENANT_DB] Transactional write repository for admin_daily_settlements.
 */
@Injectable()
export class ManagerAccountingDailySettlementRepository extends ManagerAccountingDailySettlementRepositoryBase {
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

    // U30-B06: Acquire per-branch-date advisory lock FIRST (before reading KPIs & sibling shifts) to prevent concurrent close/payment drift.
    await manager.query(
      `SELECT pg_advisory_xact_lock(hashtext($1 || ':' || $2 || ':' || $3))`,
      [libraryId, branchId, settlementDate],
    );

    const existing = (await manager.query(
      `SELECT id::text AS id, status::text AS status, opening_cash_minor::text AS opening_cash_minor
         FROM public.admin_daily_settlements
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
          AND LOWER(shift_name) = LOWER($4) AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, branchId, settlementDate, shiftName],
    )) as Array<{ id: string; status: string; opening_cash_minor?: string }>;

    const current = existing[0];
    if (current && current.status === ManagerDailySettlementStatus.APPROVED) {
      throw new ManagerAccountingDailySettlementConflictException(true, 'Approved daily settlement cannot be overwritten.');
    }
    if (current && current.status === ManagerDailySettlementStatus.DISCREPANCY_FLAGGED) {
      throw new ManagerAccountingDailySettlementConflictException(true, 'Discrepancy-flagged settlement requires Admin review before resubmission.');
    }

    const kpis = await this.getKpis(manager, libraryId, { branchId, date: settlementDate });
    const currency = kpis.currency ?? MANAGER_DAILY_SETTLEMENT_DEFAULT_CURRENCY;

    // U30-B03: Subtract already-settled sibling shift totals on the same date & currency (excluding REJECTED) so SUM(shift rows) === daily total.
    const siblingRows = (await manager.query(
      `SELECT
         COALESCE(SUM(cash_collected_minor), 0)::text AS cash_sum,
         COALESCE(SUM(upi_collected_minor), 0)::text AS upi_sum,
         COALESCE(SUM(COALESCE(card_collected_minor, 0)), 0)::text AS card_sum,
         COALESCE(SUM(COALESCE(bank_collected_minor, 0)), 0)::text AS bank_sum,
         COALESCE(SUM(expenses_paid_minor), 0)::text AS exp_sum
       FROM public.admin_daily_settlements
       WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
         AND LOWER(shift_name) <> LOWER($4) AND UPPER(currency) = UPPER($5)
         AND UPPER(COALESCE(status::text, '')) <> 'REJECTED' AND deleted_at IS NULL`,
      [libraryId, branchId, settlementDate, shiftName, currency],
    )) as Array<{ cash_sum?: string; upi_sum?: string; card_sum?: string; bank_sum?: string; exp_sum?: string }>;
    const sib = siblingRows[0];
    const opening =
      dto.openingCashMinor !== undefined
        ? BigInt(dto.openingCashMinor)
        : BigInt(current?.opening_cash_minor ?? '0');
    const cashCollected = clampNonNeg(BigInt(kpis.totalCashCollectedMinor) - BigInt(sib?.cash_sum ?? '0'));
    const upiCollected = clampNonNeg(BigInt(kpis.totalUpiCollectedMinor) - BigInt(sib?.upi_sum ?? '0'));
    const cardCollected = clampNonNeg(BigInt(kpis.totalCardCollectedMinor ?? 0) - BigInt(sib?.card_sum ?? '0'));
    const bankCollected = clampNonNeg(BigInt(kpis.totalBankCollectedMinor ?? 0) - BigInt(sib?.bank_sum ?? '0'));
    const expensesPaid = clampNonNeg(BigInt(kpis.totalExpensesMinor) - BigInt(sib?.exp_sum ?? '0'));
    const expectedClosing = opening + cashCollected - expensesPaid;
    const actualHandover = BigInt(dto.actualHandoverCashMinor);
    const retainedFloat = BigInt(dto.retainedFloatMinor ?? 0);
    // U30-B04: Include retained drawer float in reconciliation equation so kept chillar is never flagged as shortage.
    const diff = (actualHandover + retainedFloat) - expectedClosing;
    const status =
      diff === 0n
        ? ManagerDailySettlementStatus.PENDING_APPROVAL
        : ManagerDailySettlementStatus.DISCREPANCY_FLAGGED;

    const resolvedManagerName =
      dto.managerName?.trim() ||
      (await this.resolveActorDisplayName(manager, actorId)) ||
      null;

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
                card_collected_minor = $8::bigint,
                bank_collected_minor = $9::bigint,
                expenses_paid_minor = $10::bigint,
                expected_closing_cash_minor = $11::bigint,
                actual_handover_cash_minor = $12::bigint,
                retained_float_minor = $13::bigint,
                difference_minor = $14::bigint,
                bank_deposit_slip_url = COALESCE($15, bank_deposit_slip_url),
                bank_reference_number = COALESCE($16, bank_reference_number),
                manager_notes = COALESCE($17, manager_notes),
                status = $18::public.admin_daily_settlements_status_enum,
                revision = revision + 1,
                updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $19::uuid
            AND status <> 'APPROVED' AND deleted_at IS NULL`,
        [
          libraryId, id, actorId, resolvedManagerName,
          opening.toString(), cashCollected.toString(), upiCollected.toString(),
          cardCollected.toString(), bankCollected.toString(), expensesPaid.toString(),
          expectedClosing.toString(), actualHandover.toString(), retainedFloat.toString(),
          diff.toString(), dto.bankDepositSlipUrl?.trim() || null,
          dto.bankReferenceNumber?.trim() || null, dto.managerNotes?.trim() || null,
          status, branchId,
        ],
      );
    } else {
      id = randomUUID();
      await manager.query(
        `INSERT INTO public.admin_daily_settlements (
          id, library_id, branch_id, settlement_date, shift_name, manager_id, manager_name,
          opening_cash_minor, cash_collected_minor, upi_collected_minor, card_collected_minor,
          bank_collected_minor, expenses_paid_minor, expected_closing_cash_minor,
          actual_handover_cash_minor, retained_float_minor, difference_minor, currency,
          bank_deposit_slip_url, bank_reference_number, manager_notes, status, revision
        ) VALUES (
          $1::uuid, $2::uuid, $3::uuid, $4::date, $5, $6::uuid, $7,
          $8::bigint, $9::bigint, $10::bigint, $11::bigint,
          $12::bigint, $13::bigint, $14::bigint,
          $15::bigint, $16::bigint, $17::bigint, $18,
          $19, $20, $21, $22::public.admin_daily_settlements_status_enum, 0
        )`,
        [
          id, libraryId, branchId, settlementDate, shiftName.trim(), actorId,
          resolvedManagerName,
          opening.toString(), cashCollected.toString(), upiCollected.toString(),
          cardCollected.toString(), bankCollected.toString(), expensesPaid.toString(),
          expectedClosing.toString(), actualHandover.toString(), retainedFloat.toString(),
          diff.toString(), currency, dto.bankDepositSlipUrl?.trim() || null,
          dto.bankReferenceNumber?.trim() || null, dto.managerNotes?.trim() || null, status,
        ],
      );
    }

    const settlement = await this.reloadSettlementOrThrow(manager, libraryId, id, branchId);
    return { settlement, previousStatus: current?.status ?? null, isUpdate: Boolean(current) };
  }

  private async reloadSettlementOrThrow(
    manager: EntityManager, libraryId: string, id: string, branchId: string,
  ): Promise<ManagerDailySettlementDomain> {
    const saved = await this.getSettlementById(manager, libraryId, id, branchId);
    if (!saved) {
      throw new ManagerAccountingDailySettlementNotFoundException(`Settlement ${id} could not be reloaded.`);
    }
    return saved;
  }
}
