// RESPONSIBILITY: Transactional bulk CSV renewal import helper with blacklist checks, subscription sync, ledger, and outbox.
// FLOW: ManagerFinanceRenewalsService -> importRenewalsCsvTx -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { MANAGER_RENEWALS_EVENTS } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';
import { addUtcDaysToIsoDate } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-mappers/manager-finance-renewals.mapper.js';
import { recordRenewalAuditAndOutbox } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-audit.helper.js';
import { resolveRenewalActorDisplayName } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-seat.helper.js';
import { isMemberBlacklistedTx } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-write.helper.js';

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
  const outboxEvents: Array<{ eventType: string; aggregateId: string; payload: Record<string, unknown> }> = [];
  const approvedBranchCache = new Map<string, boolean>();
  let renewedCount = 0;

  for (const row of rows) {
    if (row.validationError) {
      errors.push({ row: row.rowNumber, smartId: row.smartId, reason: row.validationError });
      continue;
    }
    if (!row.smartId) {
      errors.push({ row: row.rowNumber, smartId: '', reason: 'Missing Smart ID' });
      continue;
    }
    const params: unknown[] = [libraryId, row.smartId];
    const branchClause = actor.actorBranchId ? ' AND m.branch_id = $3::uuid' : '';
    if (actor.actorBranchId) params.push(actor.actorBranchId);
    const found = (await manager.query(
      `SELECT m.id, m.branch_id, m.plan_id, m.shift_id, m.status::text AS status, m.phone, m.expiry_date::text, m.currency,
              COALESCE(m.due_fee_minor, 0)::bigint::text AS prior_due_minor_text,
              COALESCE(p.duration_days, 30)::int AS duration_days,
              COALESCE(p.price_minor, 0)::bigint::text AS price_minor_text,
              p.status::text AS plan_status,
              p.currency AS plan_currency,
              COALESCE(sh.monthly_price_minor, 0)::bigint::text AS shift_monthly_minor_text,
              sh.currency AS shift_currency
         FROM public.admin_members m
         LEFT JOIN public.admin_membership_plans p ON p.id = m.plan_id AND p.library_id = m.library_id AND p.deleted_at IS NULL
         LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND LOWER(m.member_code) = LOWER($2) AND m.deleted_at IS NULL${branchClause}
        LIMIT 1 FOR UPDATE OF m`,
      params,
    )) as Array<{
      id: string; branch_id: string; plan_id: string | null; shift_id: string | null; status?: string;
      phone?: string | null; expiry_date: string | null; currency: string; prior_due_minor_text: string;
      duration_days: number; price_minor_text: string; plan_status?: string | null; plan_currency?: string | null;
      shift_monthly_minor_text?: string | null; shift_currency?: string | null;
    }>;
    const member = found[0];
    if (!member) {
      errors.push({ row: row.rowNumber, smartId: row.smartId, reason: 'Member not found in branch scope' });
      continue;
    }
    const upperStatus = (member.status ?? '').toUpperCase();
    if (upperStatus === 'BLOCKED' || upperStatus === 'SUSPENDED') {
      errors.push({ row: row.rowNumber, smartId: row.smartId, reason: `${upperStatus} member cannot be renewed via CSV import` });
      continue;
    }
    if (member.plan_id && (member.plan_status ?? '').toUpperCase() !== 'ACTIVE') {
      errors.push({ row: row.rowNumber, smartId: row.smartId, reason: 'Assigned membership plan is inactive or missing' });
      continue;
    }
    if (await isMemberBlacklistedTx(manager, libraryId, member.id, member.branch_id, member.phone, businessDate)) {
      errors.push({ row: row.rowNumber, smartId: row.smartId, reason: 'Blacklisted member cannot be renewed' });
      continue;
    }

    const currency = (member.currency || 'INR').trim().toUpperCase();
    const rateCurrency = (member.plan_id ? (member.plan_currency ?? currency) : (member.shift_currency ?? currency)).trim().toUpperCase();
    if (rateCurrency !== currency) {
      errors.push({ row: row.rowNumber, smartId: row.smartId, reason: `Currency mismatch (${rateCurrency} vs ${currency})` });
      continue;
    }

    const baseStart = member.expiry_date && member.expiry_date > businessDate ? member.expiry_date : businessDate;
    const durationDays = member.plan_id ? (member.duration_days || 30) : 30;
    const newExpiryDate = row.expiryDate ?? addUtcDaysToIsoDate(baseStart, durationDays);
    const planPriceBig = member.plan_id
      ? BigInt(member.price_minor_text || '0')
      : (() => {
          const monthly = BigInt(member.shift_monthly_minor_text || '0');
          if (monthly <= 0n) return 0n;
          const actualDays = Math.max(1, Math.round((Date.parse(`${newExpiryDate}T00:00:00Z`) - Date.parse(`${baseStart}T00:00:00Z`)) / 86_400_000));
          return (monthly * BigInt(actualDays) + 15n) / 30n;
        })();
    const priorDueBig = BigInt(member.prior_due_minor_text || '0');
    const paidBig = row.amountPaidMinor !== null ? BigInt(row.amountPaidMinor) : planPriceBig;
    if (paidBig > 0n) {
      let isLocked = approvedBranchCache.get(member.branch_id);
      if (isLocked === undefined) {
        const lockedDayRows = (await manager.query(
          `SELECT id FROM public.admin_daily_settlements
            WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
              AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
          [libraryId, member.branch_id, businessDate.slice(0, 10)],
        )) as Array<{ id: string }>;
        isLocked = lockedDayRows.length > 0;
        approvedBranchCache.set(member.branch_id, isLocked);
      }
      if (isLocked) {
        errors.push({ row: row.rowNumber, smartId: row.smartId, reason: 'Daily settlement for this date is APPROVED and locked; renewal payment skipped' });
        continue;
      }
    }
    if (paidBig > BigInt(Number.MAX_SAFE_INTEGER) || paidBig < BigInt(Number.MIN_SAFE_INTEGER)) {
      errors.push({ row: row.rowNumber, smartId: row.smartId, reason: 'Payment amount exceeds safe integer precision' });
      continue;
    }
    const totalDueBig = priorDueBig + planPriceBig > paidBig ? priorDueBig + planPriceBig - paidBig : 0n;
    const feeStatus = totalDueBig > 0n ? 'DUE' : 'PAID';
    const subscriptionId = randomUUID();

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
    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET status = 'EXPIRED'::public.manager_member_subscriptions_status_enum, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND status = 'ACTIVE'::public.manager_member_subscriptions_status_enum AND deleted_at IS NULL`,
      [libraryId, member.branch_id, member.id],
    );
    await manager.query(
      `INSERT INTO public.manager_member_subscriptions (
        id, library_id, branch_id, member_id, plan_id, shift_id, start_date, end_date,
        base_amount_minor, discount_minor, total_amount_minor, paid_amount_minor, due_amount_minor, currency, status
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::date, $8::date,
        $9::bigint, 0, $9::bigint, $10::bigint, $11::bigint, $12, 'ACTIVE'::public.manager_member_subscriptions_status_enum)`,
      [subscriptionId, libraryId, member.branch_id, member.id, member.plan_id, member.shift_id, baseStart, newExpiryDate, planPriceBig.toString(), paidBig.toString(), totalDueBig.toString(), currency],
    );
    // Accrual double-entry: book full renewal revenue to ACCOUNTS_RECEIVABLE even when upfront paid is 0/partial.
    if (planPriceBig > 0n) {
      await manager.query(
        `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $3::uuid, 'RENEWAL_ACCRUAL', $4::uuid, $5::date, $6::uuid, 'ACCOUNTS_RECEIVABLE', 'DEBIT', $7::bigint, $8),
                ($9::uuid, $2::uuid, $3::uuid, 'RENEWAL_ACCRUAL', $4::uuid, $5::date, $6::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $7::bigint, $8)`,
        [randomUUID(), libraryId, member.branch_id, subscriptionId, businessDate, randomUUID(), planPriceBig.toString(), currency, randomUUID()],
      );
    }
    outboxEvents.push({
      eventType: MANAGER_RENEWALS_EVENTS.SUBSCRIPTION_RENEWED,
      aggregateId: subscriptionId,
      payload: { memberId: member.id, branchId: member.branch_id, planId: member.plan_id, newExpiryDate, source: 'CSV_IMPORT' },
    });

    if (paidBig > 0n) {
      const paymentId = randomUUID();
      const receiptNumber = `RCP-CSV-${businessDate.replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`;
      const receivedBy = await resolveRenewalActorDisplayName(manager, libraryId, actor.actorId);
      await manager.query(
        `INSERT INTO public.admin_payments (
           id, library_id, branch_id, receipt_number, member_id, payment_date, amount_minor,
           late_fee_minor, currency, mode, received_by, status, remark
         ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::date, $7::bigint, 0, $8,
           $9::public.admin_payments_mode_enum, $10, 'PAID'::public.admin_payments_status_enum, $11)`,
        [paymentId, libraryId, member.branch_id, receiptNumber, member.id, businessDate, paidBig.toString(), currency, row.paymentMode, receivedBy, row.remark],
      );
      const debitAccount = DEBIT_ACCOUNT_BY_MODE[String(row.paymentMode).toUpperCase()] ?? 'CASH_RECEIPTS';
      const maxArCredit = priorDueBig + planPriceBig;
      const arCreditBig = paidBig > maxArCredit ? maxArCredit : paidBig;
      const directRevBig = paidBig - arCreditBig;
      if (arCreditBig > 0n) {
        await manager.query(
          `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
           VALUES ($1::uuid, $2::uuid, $8::uuid, 'RENEWAL', $9::uuid, $10::date, $3::uuid, $4, 'DEBIT', $5::bigint, $6),
                  ($7::uuid, $2::uuid, $8::uuid, 'RENEWAL', $9::uuid, $10::date, $3::uuid, 'ACCOUNTS_RECEIVABLE', 'CREDIT', $5::bigint, $6)`,
          [randomUUID(), libraryId, randomUUID(), debitAccount, arCreditBig.toString(), currency, randomUUID(), member.branch_id, paymentId, businessDate],
        );
      }
      if (directRevBig > 0n) {
        await manager.query(
          `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
           VALUES ($1::uuid, $2::uuid, $8::uuid, 'RENEWAL', $9::uuid, $10::date, $3::uuid, $4, 'DEBIT', $5::bigint, $6),
                  ($7::uuid, $2::uuid, $8::uuid, 'RENEWAL', $9::uuid, $10::date, $3::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $5::bigint, $6)`,
          [randomUUID(), libraryId, randomUUID(), debitAccount, directRevBig.toString(), currency, randomUUID(), member.branch_id, paymentId, businessDate],
        );
      }
      outboxEvents.push({
        eventType: MANAGER_RENEWALS_EVENTS.PAYMENT_CREATED,
        aggregateId: paymentId,
        payload: { memberId: member.id, branchId: member.branch_id, receiptNumber, amountMinor: Number(paidBig), mode: row.paymentMode, currency },
      });
    }
    renewedCount += 1;
  }

  await recordRenewalAuditAndOutbox(manager, {
    actor, libraryId, resourceType: 'admin_members', resourceId: libraryId,
    operation: 'FINANCE_RENEWAL_BULK_IMPORT',
    detail: `Bulk CSV renewal import: ${renewedCount} renewed, ${errors.length} skipped`,
    oldValue: {}, newValue: { processedCount: rows.length, renewedCount, skippedCount: errors.length },
    outboxEvents,
  });

  return { processedCount: rows.length, renewedCount, skippedCount: errors.length, errors: errors.slice(0, 50) };
}
