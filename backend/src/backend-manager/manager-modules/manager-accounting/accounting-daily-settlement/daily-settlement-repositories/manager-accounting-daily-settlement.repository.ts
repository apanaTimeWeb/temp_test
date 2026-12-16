// RESPONSIBILITY: Parameterized SQL repository for manager daily cash settlements (admin_daily_settlements).
// FLOW: ManagerAccountingDailySettlementService -> ManagerAccountingDailySettlementRepository -> PostgreSQL (admin_daily_settlements)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { ManagerAccountingDailySettlementNotFoundException } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-exceptions/manager-accounting-daily-settlement.exceptions.js';
import { ManagerAccountingDailySettlementRepositoryBase } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-repositories/manager-accounting-daily-settlement-base.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerDailySettlementDomain,
  ManagerDailySettlementKpisDomain,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-domain/manager-accounting-daily-settlement.domain.js';
import type {
  ManagerDailySettlementQueryDto,
  SettleManagerShiftDto,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-dto/manager-accounting-daily-settlement.dto.js';

/**
 * [Scope: TENANT_DB] manager-accounting-daily-settlement.repository implementation.
 */
@Injectable()
export class ManagerAccountingDailySettlementRepository extends ManagerAccountingDailySettlementRepositoryBase {

  async settleShift(
    manager: EntityManager,
    libraryId: string,
    shiftName: string,
    dto: SettleManagerShiftDto,
  ): Promise<ManagerDailySettlementDomain> {
    const settlementDate = dto.settlementDate ? dto.settlementDate.slice(0, 10) : new Date().toISOString().slice(0, 10);
    let branchId = dto.branchId;
    if (!branchId) {
      const branchRows = (await manager.query(
        `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC LIMIT 1`,
        [libraryId],
      )) as Array<{ id: string }>;
      branchId = branchRows[0]?.id;
    }
    if (!branchId) {
      throw new ManagerAccountingDailySettlementNotFoundException('No active branch found for daily settlement.');
    }
    const kpis = await this.getKpis(manager, libraryId, { branchId, date: settlementDate });
    const opening = dto.openingCashMinor ?? 0;
    const expectedClosing = opening + kpis.totalCashCollectedMinor - kpis.totalExpensesMinor;
    const diff = dto.actualHandoverCashMinor - expectedClosing;
    const status = diff === 0 ? 'PENDING_APPROVAL' : 'DISCREPANCY_FLAGGED';

    await manager.query(
      `SELECT pg_advisory_xact_lock(hashtext($1 || ':' || $2 || ':' || $3 || ':' || LOWER($4)))`,
      [libraryId, branchId, settlementDate, shiftName],
    );

    const existing = (await manager.query(
      `SELECT id FROM public.admin_daily_settlements
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
          AND LOWER(shift_name) = LOWER($4) AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, branchId, settlementDate, shiftName],
    )) as Array<{ id: string }>;

    let id: string;
    if (existing[0]) {
      id = existing[0].id;
      await manager.query(
        `UPDATE public.admin_daily_settlements
            SET manager_id = COALESCE($3::uuid, manager_id),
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
                status = $15,
                updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [
          libraryId,
          id,
          dto.managerId ?? null,
          dto.managerName?.trim() ?? null,
          opening,
          kpis.totalCashCollectedMinor,
          kpis.totalUpiCollectedMinor,
          kpis.totalExpensesMinor,
          expectedClosing,
          dto.actualHandoverCashMinor,
          diff,
          dto.bankDepositSlipUrl?.trim() ?? null,
          dto.bankReferenceNumber?.trim() ?? null,
          dto.managerNotes?.trim() ?? null,
          status,
        ],
      );
    } else {
      id = randomUUID();
      await manager.query(
        `INSERT INTO public.admin_daily_settlements (
          id, library_id, branch_id, settlement_date, shift_name, manager_id, manager_name,
          opening_cash_minor, cash_collected_minor, upi_collected_minor, expenses_paid_minor,
          expected_closing_cash_minor, actual_handover_cash_minor, difference_minor, currency,
          bank_deposit_slip_url, bank_reference_number, manager_notes, status
        ) VALUES (
          $1::uuid, $2::uuid, $3::uuid, $4::date, $5, $6::uuid, $7,
          $8::bigint, $9::bigint, $10::bigint, $11::bigint,
          $12::bigint, $13::bigint, $14::bigint, 'INR',
          $15, $16, $17, $18
        )`,
        [
          id,
          libraryId,
          branchId,
          settlementDate,
          shiftName.trim(),
          dto.managerId ?? null,
          dto.managerName?.trim() || 'Branch Manager',
          opening,
          kpis.totalCashCollectedMinor,
          kpis.totalUpiCollectedMinor,
          kpis.totalExpensesMinor,
          expectedClosing,
          dto.actualHandoverCashMinor,
          diff,
          dto.bankDepositSlipUrl?.trim() ?? null,
          dto.bankReferenceNumber?.trim() ?? null,
          dto.managerNotes?.trim() ?? null,
          status,
        ],
      );
    }

    const saved = await this.repositoryGetById(manager, libraryId, id);
    return saved;
  }

  private async repositoryGetById(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<ManagerDailySettlementDomain> {
    const saved = await this.getSettlementById(manager, libraryId, id);
    if (!saved) {
      throw new ManagerAccountingDailySettlementNotFoundException(`Settlement ${id} could not be reloaded after persistence.`);
    }
    return saved;
  }
}
