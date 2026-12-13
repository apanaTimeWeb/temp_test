// RESPONSIBILITY: Repository for TENANT_DB admin_daily_settlements (Rule 7).
// FLOW: AdminAccountingDailySettlementService -> AdminAccountingDailySettlementRepository -> PostgreSQL (admin_daily_settlements)

import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { AdminAccountingDailySettlementRepositoryBase } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement-base.repository.js';

import type { EntityManager } from 'typeorm';
import type { AdminAccountingDailySettlementDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-domain/admin-accounting-daily-settlement.domain.js';

interface SettlementRow {
  id: string; library_id: string; branch_id: string; settlement_date: string; shift_name: string;
  manager_id: string; manager_name: string | null; opening_cash_minor: string; cash_collected_minor: string;
  upi_collected_minor: string; expenses_paid_minor: string; expected_closing_cash_minor: string;
  actual_handover_cash_minor: string; difference_minor: string; currency: string;
  bank_deposit_slip_url: string | null; bank_reference_number: string | null;
  manager_notes: string | null; admin_notes: string | null; status: string;
  resolution_action: string | null; approved_by: string | null; approved_at: Date | string | null; created_at: Date | string;
}

@Injectable()
export class AdminAccountingDailySettlementRepository extends AdminAccountingDailySettlementRepositoryBase {

  /**
   * [Scope: TENANT_DB] Creates a daily cash settlement record and computes expected closing & difference server-side.
   */
  async createSettlement(
    manager: EntityManager,
    input: {
      libraryId: string; branchId: string; settlementDate: string; shiftName: string; managerId: string;
      managerName: string | null; openingCashMinor: number; cashCollectedMinor: number; upiCollectedMinor: number;
      expensesPaidMinor: number; actualHandoverCashMinor: number; currency: string;
      bankDepositSlipUrl: string | null; bankReferenceNumber: string | null; managerNotes: string | null;
    },
  ): Promise<AdminAccountingDailySettlementDomain> {
    const expectedClosing =
      BigInt(input.openingCashMinor) + BigInt(input.cashCollectedMinor) - BigInt(input.expensesPaidMinor);
    const difference = BigInt(input.actualHandoverCashMinor) - expectedClosing;
    const rows = (await manager.query(
      `INSERT INTO public.admin_daily_settlements
        (id, library_id, branch_id, settlement_date, shift_name, manager_id, manager_name, opening_cash_minor,
         cash_collected_minor, upi_collected_minor, expenses_paid_minor, expected_closing_cash_minor,
         actual_handover_cash_minor, difference_minor, currency, bank_deposit_slip_url, bank_reference_number,
         manager_notes, status, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::date, $5, $6::uuid, $7, $8::bigint,
               $9::bigint, $10::bigint, $11::bigint, $12::bigint,
               $13::bigint, $14::bigint, $15, $16, $17, $18, 'PENDING_APPROVAL', 0)
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, settlement_date::text AS settlement_date,
                 shift_name, manager_id::text AS manager_id, manager_name, opening_cash_minor::text AS opening_cash_minor,
                 cash_collected_minor::text AS cash_collected_minor, upi_collected_minor::text AS upi_collected_minor,
                 expenses_paid_minor::text AS expenses_paid_minor, expected_closing_cash_minor::text AS expected_closing_cash_minor,
                 actual_handover_cash_minor::text AS actual_handover_cash_minor, difference_minor::text AS difference_minor,
                 currency, bank_deposit_slip_url, bank_reference_number, manager_notes, admin_notes,
                 status, resolution_action, approved_by, approved_at, created_at`,
      [
        randomUUID(), input.libraryId, input.branchId, input.settlementDate, input.shiftName, input.managerId,
        input.managerName, String(input.openingCashMinor), String(input.cashCollectedMinor), String(input.upiCollectedMinor),
        String(input.expensesPaidMinor), String(expectedClosing), String(input.actualHandoverCashMinor), String(difference),
        input.currency, input.bankDepositSlipUrl, input.bankReferenceNumber, input.managerNotes,
      ],
    )) as SettlementRow[];
    if (!rows[0]) throw new InternalServerErrorException('SETTLEMENT_INSERT_EMPTY_RESULT');
    return this.mapRow(rows[0]);
  }


  /**
   * [Scope: TENANT_DB] Verifies and approves/flags a settlement record.
   */
  async verifySettlement(
    manager: EntityManager,
    libraryId: string,
    settlementId: string,
    input: { status: string; resolutionAction: string | null; approvedBy: string; adminNotes: string | null },
    branchId?: string,
  ): Promise<AdminAccountingDailySettlementDomain | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_daily_settlements
       SET status = $3,
           resolution_action = COALESCE($4, resolution_action),
           approved_by = $5,
           approved_at = clock_timestamp(),
           admin_notes = COALESCE($6, admin_notes),
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($7::uuid IS NULL OR branch_id = $7::uuid) AND deleted_at IS NULL
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, settlement_date::text AS settlement_date,
                 shift_name, manager_id::text AS manager_id, manager_name, opening_cash_minor::text AS opening_cash_minor,
                 cash_collected_minor::text AS cash_collected_minor, upi_collected_minor::text AS upi_collected_minor,
                 expenses_paid_minor::text AS expenses_paid_minor, expected_closing_cash_minor::text AS expected_closing_cash_minor,
                 actual_handover_cash_minor::text AS actual_handover_cash_minor, difference_minor::text AS difference_minor,
                 currency, bank_deposit_slip_url, bank_reference_number, manager_notes, admin_notes,
                 status, resolution_action, approved_by, approved_at, created_at`,
      [libraryId, settlementId, input.status, input.resolutionAction, input.approvedBy, input.adminNotes, branchId ?? null],
    )) as SettlementRow[];
    return rows[0] ? this.mapRow(rows[0]) : null;
  }
}
