// RESPONSIBILITY: Transactional bulk CSV renewal import helper with member row locks, payments, and double-entry ledger writes.
// FLOW: ManagerFinanceRenewalsService -> importRenewalsCsvTx -> PostgreSQL (admin_members, admin_payments, ledger_entries, audit_logs)

import { randomBytes, randomUUID } from 'node:crypto';

import { addUtcDaysToIsoDate } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-mappers/manager-finance-renewals.mapper.js';
import { recordRenewalAuditAndOutbox } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ParsedRenewalCsvRow } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-csv-parse.helper.js';
import type { ManagerRenewalsActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-types/manager-finance-renewals.types.js';

export interface RenewalCsvImportResult {
  readonly processedCount: number;
  readonly renewedCount: number;
  readonly skippedCount: number;
  readonly errors: Array<{ row: number; smartId: string; reason: string }>;
}

const DEBIT_ACCOUNT_BY_MODE: Record<string, string> = {
  UPI: 'UPI_CLEARING',
  CARD: 'CARD_SETTLEMENT',
  BANK: 'BANK_SETTLEMENT',
  BANK_TRANSFER: 'BANK_SETTLEMENT',
};

export async function importRenewalsCsvTx(
  manager: EntityManager,
  libraryId: string,
  businessDate: string,
  rows: readonly ParsedRenewalCsvRow[],
  actor: ManagerRenewalsActorContext,
): Promise<RenewalCsvImportResult> {
  const errors: Array<{ row: number; smartId: string; reason: string }> = [];
  let renewedCount = 0;

  for (const row of rows) {
    if (!row.smartId) {
      errors.push({ row: row.rowNumber, smartId: '', reason: 'Missing Smart ID' });
      continue;
    }
    const params: unknown[] = [libraryId, row.smartId];
    const branchClause = actor.actorBranchId ? ' AND m.branch_id = $3::uuid' : '';
    if (actor.actorBranchId) params.push(actor.actorBranchId);
    const found = (await manager.query(
      `SELECT m.id, m.branch_id, m.plan_id, m.shift_id, m.expiry_date::text, m.currency,
              COALESCE(m.due_fee_minor, 0)::bigint::text AS prior_due_minor_text,
              COALESCE(p.duration_days, 30)::int AS duration_days,
              COALESCE(p.price_minor, 0)::bigint::text AS price_minor_text
         FROM public.admin_members m
         LEFT JOIN public.admin_membership_plans p ON p.id = m.plan_id AND p.library_id = m.library_id AND p.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND LOWER(m.member_code) = LOWER($2) AND m.deleted_at IS NULL${branchClause}
        LIMIT 1 FOR UPDATE OF m`,
      params,
    )) as Array<{ id: string; branch_id: string; plan_id: string | null; shift_id: string | null; expiry_date: string | null; currency: string; prior_due_minor_text: string; duration_days: number; price_minor_text: string }>;
    const member = found[0];
    if (!member) {
      errors.push({ row: row.rowNumber, smartId: row.smartId, reason: 'Member not found in branch scope' });
      continue;
    }
    const baseStart = member.expiry_date && member.expiry_date > businessDate ? member.expiry_date : businessDate;
    const newExpiryDate = row.expiryDate ?? addUtcDaysToIsoDate(baseStart, member.duration_days || 30);
    const planPriceBig = BigInt(member.price_minor_text || '0');
    const priorDueBig = BigInt(member.prior_due_minor_text || '0');
    const paidBig = row.amountPaidMinor !== null ? BigInt(row.amountPaidMinor) : planPriceBig;
    const totalDueBig = priorDueBig + planPriceBig > paidBig ? priorDueBig + planPriceBig - paidBig : 0n;
    const feeStatus = totalDueBig > 0n ? 'DUE' : 'PAID';

    await manager.query(
      `UPDATE public.admin_members
          SET status = 'ACTIVE'::public.admin_members_status_enum,
              fee_status = $3::public.admin_members_fee_status_enum,
              expiry_date = $4::date,
              total_paid_minor = COALESCE(total_paid_minor, 0) + $5::bigint,
              due_fee_minor = $6::bigint,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $7::uuid AND deleted_at IS NULL`,
      [libraryId, member.branch_id, feeStatus, newExpiryDate, paidBig.toString(), totalDueBig.toString(), member.id],
    );

    if (paidBig > 0n) {
      const paymentId = randomUUID();
      const receiptNumber = `RCP-CSV-${businessDate.replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`;
      await manager.query(
        `INSERT INTO public.admin_payments (
           id, library_id, branch_id, receipt_number, member_id, payment_date, amount_minor,
           late_fee_minor, currency, mode, received_by, status, remark
         ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::date, $7::bigint, 0, $8,
           $9::public.admin_payments_mode_enum, $10, 'PAID'::public.admin_payments_status_enum, $11)`,
        [paymentId, libraryId, member.branch_id, receiptNumber, member.id, businessDate, paidBig.toString(), member.currency || 'INR', row.paymentMode, actor.actorId?.trim() || 'Manager', row.remark],
      );
      const debitAccount = DEBIT_ACCOUNT_BY_MODE[String(row.paymentMode).toUpperCase()] ?? 'CASH_RECEIPTS';
      await manager.query(
        `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $8::uuid, 'RENEWAL', $9::uuid, $10::date, $3::uuid, $4, 'DEBIT', $5::bigint, $6),
                ($7::uuid, $2::uuid, $8::uuid, 'RENEWAL', $9::uuid, $10::date, $3::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $5::bigint, $6)`,
        [randomUUID(), libraryId, randomUUID(), debitAccount, paidBig.toString(), member.currency || 'INR', randomUUID(), member.branch_id, paymentId, businessDate],
      );
    }
    renewedCount += 1;
  }

  await recordRenewalAuditAndOutbox(manager, {
    actor, libraryId, resourceType: 'admin_members', resourceId: libraryId,
    operation: 'FINANCE_RENEWAL_BULK_IMPORT',
    detail: `Bulk CSV renewal import: ${renewedCount} renewed, ${errors.length} skipped`,
    oldValue: {}, newValue: { processedCount: rows.length, renewedCount, skippedCount: errors.length },
    outboxEvents: [],
  });

  return { processedCount: rows.length, renewedCount, skippedCount: errors.length, errors: errors.slice(0, 50) };
}
