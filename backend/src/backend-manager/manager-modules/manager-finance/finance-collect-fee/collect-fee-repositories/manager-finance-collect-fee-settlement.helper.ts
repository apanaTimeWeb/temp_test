// RESPONSIBILITY: Module-local transactional helpers for partial FIFO fine settlement, promise fulfillment, trust score parity, and blacklist checks.
// FLOW: ManagerFinanceCollectFeeRepository -> settlement.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { computeMemberTrustScore } from '@/core/utils/trust-score.utils.js';

import type { EntityManager } from 'typeorm';

export { computeMemberTrustScore };

/** Checks whether a member's phone is actively blacklisted for the library/branch. */
export async function isMemberPhoneBlacklistedTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  phone: string | null | undefined,
): Promise<boolean> {
  const digits = (phone ?? '').replace(/\D/g, '').slice(-10);
  if (digits.length < 7) return false;
  const rows = (await manager.query(
    `SELECT 1 AS ok FROM public.admin_blacklist_entries
      WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'BLACKLISTED'
        AND (ban_valid_until IS NULL OR ban_valid_until >= (NOW() AT TIME ZONE COALESCE(
          (SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
          'Asia/Kolkata'))::date)
        AND (ban_scope::text = 'NETWORK_WIDE' OR branch_id = $2::uuid)
        AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g'), 10) = $3
      LIMIT 1`,
    [libraryId, branchId, digits],
  )) as Array<{ ok: number }>;
  return rows.length > 0;
}

/** Posts balanced PAYMENT ledger entries crediting ACCOUNTS_RECEIVABLE for accrued dues (prevents double-revenue), MEMBER_FEE_REVENUE for fresh revenue, and FINE_REVENUE for late fees. */
export async function postPaymentRevenueJournalTx(
  manager: EntityManager,
  input: {
    readonly libraryId: string;
    readonly branchId: string;
    readonly paymentId: string;
    readonly businessDate: string;
    readonly mode: string;
    readonly amountBig: bigint;
    readonly receivableSettledBig?: bigint;
    readonly lateFeeBig: bigint;
    readonly currency: string;
  },
  journalId: string,
  makeId: () => string,
): Promise<void> {
  const total = input.amountBig + input.lateFeeBig;
  if (total <= 0n) return;
  const debitAcct =
    ({ UPI: 'UPI_CLEARING', CARD: 'CARD_SETTLEMENT', BANK: 'BANK_SETTLEMENT', BANK_TRANSFER: 'BANK_SETTLEMENT' } as Record<string, string>)[
      String(input.mode).toUpperCase()
    ] ?? 'CASH_RECEIPTS';

  const arBig = input.receivableSettledBig !== undefined && input.receivableSettledBig > 0n
    ? (input.receivableSettledBig > input.amountBig ? input.amountBig : input.receivableSettledBig)
    : 0n;
  const directRevBig = input.amountBig - arBig;

  const lines: Array<{ account: string; direction: 'DEBIT' | 'CREDIT'; amount: bigint }> = [
    { account: debitAcct, direction: 'DEBIT', amount: total },
  ];
  if (arBig > 0n) lines.push({ account: 'ACCOUNTS_RECEIVABLE', direction: 'CREDIT', amount: arBig });
  if (directRevBig > 0n) lines.push({ account: 'MEMBER_FEE_REVENUE', direction: 'CREDIT', amount: directRevBig });
  if (input.lateFeeBig > 0n) lines.push({ account: 'FINE_REVENUE', direction: 'CREDIT', amount: input.lateFeeBig });

  const values: string[] = [];
  const params: unknown[] = [];
  for (const line of lines) {
    const base = params.length;
    params.push(
      makeId(), input.libraryId, input.branchId, input.paymentId, input.businessDate,
      journalId, line.account, line.direction, line.amount.toString(), input.currency,
    );
    values.push(
      `($${base + 1}::uuid, $${base + 2}::uuid, $${base + 3}::uuid, 'PAYMENT', $${base + 4}::uuid, $${base + 5}::date, $${base + 6}::uuid, $${base + 7}, $${base + 8}, $${base + 9}::bigint, $${base + 10})`,
    );
  }
  await manager.query(
    `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
     VALUES ${values.join(', ')}`,
    params,
  );
}

/** Settles open manager_fines FIFO supporting partial payments via paid_minor and revision+1. */
export async function settleOpenFinesFifoTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
  paymentId: string,
  lateFeeBig: bigint,
  currency?: string,
): Promise<void> {
  if (lateFeeBig <= 0n) return;
  const openFines = (await manager.query(
    `SELECT id::text AS id,
            COALESCE(amount_minor, 0)::bigint::text AS amount_minor_text,
            COALESCE(waived_minor, 0)::bigint::text AS waived_minor_text,
            COALESCE(paid_minor, 0)::bigint::text AS paid_minor_text,
            currency
       FROM public.manager_fines
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
        AND ($4::text IS NULL OR UPPER(COALESCE(currency, 'INR')) = UPPER($4::text))
        AND status::text IN ('PENDING', 'PARTIAL', 'OVERDUE') AND deleted_at IS NULL
      ORDER BY due_date ASC, created_at ASC, id ASC
      FOR UPDATE`,
    [libraryId, branchId, memberId, currency ?? null],
  )) as Array<{ id: string; amount_minor_text: string; waived_minor_text: string; paid_minor_text?: string; currency?: string }>;

  let remaining = lateFeeBig;
  for (const fine of openFines) {
    if (remaining <= 0n) break;
    const netDue = BigInt(fine.amount_minor_text) - BigInt(fine.waived_minor_text) - BigInt(fine.paid_minor_text ?? '0');
    if (netDue <= 0n) continue;
    const applied = remaining >= netDue ? netDue : remaining;
    const nextStatus = applied >= netDue ? 'PAID' : 'PARTIAL';
    await manager.query(
      `INSERT INTO public.manager_fine_payments (id, library_id, branch_id, fine_id, payment_id, amount_minor, currency)
       VALUES (gen_random_uuid(), $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, $6)`,
      [libraryId, branchId, fine.id, paymentId, applied.toString(), fine.currency || 'INR'],
    );
    await manager.query(
      `UPDATE public.manager_fines
          SET paid_minor = COALESCE(paid_minor, 0) + $4::bigint,
              status = $5::public.manager_fines_status_enum,
              payment_id = COALESCE(payment_id, $3::uuid),
              paid_at = CASE WHEN $5::text = 'PAID' THEN NOW() ELSE paid_at END,
              revision = revision + 1,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $6::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, fine.id, paymentId, applied.toString(), nextStatus, branchId],
    );
    remaining -= applied;
  }
}

/** Fulfills a linked payment promise only when payment covers promised_amount_minor, updating trust score uniformly. */
export async function fulfillLinkedPromiseAndTrustTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
  promiseId: string,
  businessDate: string,
  collectedTotalBig: bigint,
): Promise<void> {
  const pRows = (await manager.query(
    `SELECT id::text AS id, COALESCE(promised_amount_minor, 0)::bigint::text AS promised_minor_text
       FROM public.manager_payment_promises
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
        AND id = $4::uuid AND status::text <> 'FULFILLED' AND deleted_at IS NULL
      FOR UPDATE`,
    [libraryId, branchId, memberId, promiseId],
  )) as Array<{ id: string; promised_minor_text?: string }>;
  const promise = pRows[0];
  if (!promise) return;
  const promisedMinor = BigInt(promise.promised_minor_text ?? '0');
  if (promisedMinor > 0n && collectedTotalBig < promisedMinor) return;

  await manager.query(
    `UPDATE public.manager_payment_promises
        SET status = 'FULFILLED'::public.manager_payment_promises_status_enum,
            fulfilled_date = $5::date,
            updated_at = NOW()
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
        AND id = $4::uuid AND status::text <> 'FULFILLED' AND deleted_at IS NULL`,
    [libraryId, branchId, memberId, promiseId, businessDate],
  );

  const statsRows = (await manager.query(
    `SELECT COUNT(*)::int AS total,
            COALESCE(SUM(times_changed), 0)::int AS changed,
            COUNT(*) FILTER (WHERE status::text = 'FULFILLED')::int AS fulfilled,
            COUNT(*) FILTER (WHERE status::text = 'BROKEN')::int AS broken
       FROM public.manager_payment_promises
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid AND deleted_at IS NULL`,
    [libraryId, branchId, memberId],
  )) as Array<{ total: number; changed: number; fulfilled: number; broken?: number }>;
  const total = Number(statsRows[0]?.total ?? 0);
  const changed = Number(statsRows[0]?.changed ?? 0);
  const fulfilled = Number(statsRows[0]?.fulfilled ?? 0);
  const broken = Number(statsRows[0]?.broken ?? 0);
  const { score, badge } = computeMemberTrustScore(changed, broken, fulfilled);

  await manager.query(
    `INSERT INTO public.manager_member_trust_scores (
       id, library_id, branch_id, member_id, trust_score, total_promises, times_changed, fulfilled_count, badge
     ) VALUES (
       gen_random_uuid(), $1::uuid, $2::uuid, $3::uuid, $4::int, $5::int, $6::int, $7::int,
       $8::public.manager_member_trust_scores_badge_enum
     )
     ON CONFLICT (library_id, member_id) DO UPDATE SET
       branch_id = EXCLUDED.branch_id,
       trust_score = EXCLUDED.trust_score,
       total_promises = EXCLUDED.total_promises,
       times_changed = EXCLUDED.times_changed,
       fulfilled_count = EXCLUDED.fulfilled_count,
       badge = EXCLUDED.badge,
       updated_at = NOW()`,
    [libraryId, branchId, memberId, score, total, changed, fulfilled, badge],
  );
}

/** Inserts or updates the active PENDING payment promise for remaining due after partial payment (respects UQ_mgr_ptp_active_member). */
export async function upsertPartialPaymentPromiseTx(
  manager: EntityManager,
  input: {
    readonly libraryId: string;
    readonly branchId: string;
    readonly memberId: string;
    readonly remainingDueBig: bigint;
    readonly currency: string;
    readonly expectedDate: string;
    readonly receiptNumber: string;
  },
): Promise<string | null> {
  if (input.remainingDueBig <= 0n || !/^\d{4}-\d{2}-\d{2}$/.test(input.expectedDate)) return null;
  const noteText = `Auto-created on partial payment (${input.receiptNumber})`.slice(0, 255);
  const existingRows = (await manager.query(
    `SELECT id::text AS id
       FROM public.manager_payment_promises
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
        AND status IN ('PENDING'::public.manager_payment_promises_status_enum, 'OVERDUE'::public.manager_payment_promises_status_enum)
        AND deleted_at IS NULL
      ORDER BY expected_date ASC, created_at ASC, id ASC
      LIMIT 1
      FOR UPDATE`,
    [input.libraryId, input.branchId, input.memberId],
  )) as Array<{ id: string }>;
  const existing = existingRows[0];
  if (existing?.id) {
    await manager.query(
      `UPDATE public.manager_payment_promises
          SET promised_amount_minor = $3::bigint,
              expected_date = $4::date,
              times_changed = times_changed + 1,
              status = 'PENDING'::public.manager_payment_promises_status_enum,
              notes = $5,
              revision = revision + 1,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [input.libraryId, existing.id, input.remainingDueBig.toString(), input.expectedDate, noteText],
    );
    return existing.id;
  }
  const newId = randomUUID();
  await manager.query(
    `INSERT INTO public.manager_payment_promises (
       id, library_id, branch_id, member_id, promised_amount_minor, currency, expected_date, times_changed, status, notes
     ) VALUES (
       $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, $6, $7::date, 0,
       'PENDING'::public.manager_payment_promises_status_enum, $8
     )`,
    [newId, input.libraryId, input.branchId, input.memberId, input.remainingDueBig.toString(), input.currency, input.expectedDate, noteText],
  );
  return newId;
}
