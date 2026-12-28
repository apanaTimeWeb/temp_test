// RESPONSIBILITY: Pure SQL-row-to-domain mapper and LIKE-pattern helper for daily settlements (Rule 89, Rule 92).
// FLOW: ReadRepository | WriteRepository -> mapSettlementRow -> AdminAccountingDailySettlementDomain

import type { AdminAccountingDailySettlementDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-domain/admin-accounting-daily-settlement.domain.js';
import type { SettlementRow } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-types/admin-accounting-daily-settlement.types.js';

/**
 * Escapes SQL LIKE wildcards so user search text matches literally.
 */
export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

/**
 * Maps a raw PostgreSQL settlement row into the pure domain model with UTC ISO timestamps.
 */
export function mapSettlementRow(r: SettlementRow): AdminAccountingDailySettlementDomain {
  return {
    id: r.id,
    libraryId: r.library_id,
    branchId: r.branch_id,
    branchName: r.branch_name ?? '',
    settlementDate: r.settlement_date,
    shiftName: r.shift_name,
    managerId: r.manager_id,
    managerName: r.manager_name,
    openingCashMinor: String(r.opening_cash_minor),
    cashCollectedMinor: String(r.cash_collected_minor),
    upiCollectedMinor: String(r.upi_collected_minor),
    ...(r.card_collected_minor !== undefined && r.card_collected_minor !== null ? { cardCollectedMinor: String(r.card_collected_minor) } : {}),
    ...(r.bank_collected_minor !== undefined && r.bank_collected_minor !== null ? { bankCollectedMinor: String(r.bank_collected_minor) } : {}),
    expensesPaidMinor: String(r.expenses_paid_minor),
    expectedClosingCashMinor: String(r.expected_closing_cash_minor),
    actualHandoverCashMinor: String(r.actual_handover_cash_minor),
    ...(r.retained_float_minor !== undefined && r.retained_float_minor !== null ? { retainedFloatMinor: String(r.retained_float_minor) } : {}),
    differenceMinor: String(r.difference_minor),
    currency: r.currency,
    bankDepositSlipUrl: r.bank_deposit_slip_url,
    bankReferenceNumber: r.bank_reference_number,
    managerNotes: r.manager_notes,
    adminNotes: r.admin_notes,
    status: r.status,
    discrepancyReason: r.discrepancy_reason ?? null,
    resolutionAction: r.resolution_action,
    approvedBy: r.approved_by,
    approvedAt: r.approved_at ? (r.approved_at instanceof Date ? r.approved_at.toISOString() : String(r.approved_at)) : null,
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
  };
}
