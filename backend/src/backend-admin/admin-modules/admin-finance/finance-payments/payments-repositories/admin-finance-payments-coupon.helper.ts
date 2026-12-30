// RESPONSIBILITY: Atomic coupon redemption, ISO-4217 minor-unit discount calculation, ledger posting, and exact reversal for finance-payments.
// FLOW: admin-finance-payments-write.repository.ts -> admin-finance-payments-coupon.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { AdminFinancePaymentsConflictException } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-exceptions/admin-finance-payments.exceptions.js';
import { computeCouponCreditMinor } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-mappers/admin-finance-payments.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminFinancePaymentCreateInput,
  AdminPaymentDbRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-types/admin-finance-payments.types.js';

export async function redeemCouponAndComputeDiscount(
  manager: EntityManager,
  input: AdminFinancePaymentCreateInput,
  currentDueFeeMinor: bigint | null,
): Promise<bigint> {
  if (!input.couponId) return 0n;
  const rows = (await manager.query(
    `SELECT id, discount_type::text AS discount_type, discount_value, currency, used_count, max_uses
       FROM public.admin_coupons
      WHERE library_id = $1::uuid AND id = $2::uuid AND status::text = 'ACTIVE' AND used_count < max_uses AND deleted_at IS NULL
        AND (valid_from IS NULL OR valid_from <= COALESCE((SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'UTC'))::date FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), CURRENT_DATE))
        AND (valid_until IS NULL OR valid_until >= COALESCE((SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'UTC'))::date FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), CURRENT_DATE))
        AND (discount_type::text <> 'FLAT' OR UPPER(COALESCE(currency, 'INR')) = UPPER($3))
        AND (branch_applicability IS NULL OR BTRIM(branch_applicability) = '' OR LOWER(BTRIM(branch_applicability)) IN ('all', 'all branches')
          OR EXISTS (SELECT 1 FROM unnest(string_to_array(LOWER(branch_applicability), ',')) AS tok
            WHERE BTRIM(tok) = LOWER(BTRIM($4))
               OR (BTRIM(tok) !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                   AND BTRIM(tok) = COALESCE((SELECT LOWER(BTRIM(b.name)) FROM public.branches b WHERE b.library_id = $1::uuid AND b.id = $4::uuid AND b.deleted_at IS NULL LIMIT 1), ''))))
      LIMIT 1 FOR UPDATE`,
    [input.libraryId, input.couponId, input.currency, input.branchId],
  )) as Array<{ id: string; discount_type?: string; discount_value?: number | string; currency?: string | null }>;
  if (rows.length === 0) throw new AdminFinancePaymentsConflictException('FINANCE.COUPON.REDEMPTION_FAILED');
  const discountType = String(rows[0].discount_type ?? '').toUpperCase();
  const discountValue = Number(rows[0].discount_value ?? 0);
  if ((discountType !== 'FLAT' && discountType !== 'PERCENT') || !Number.isFinite(discountValue) || discountValue <= 0) {
    throw new AdminFinancePaymentsConflictException('FINANCE.COUPON.INVALID_DISCOUNT_VALUE');
  }
  if (discountType === 'PERCENT' && discountValue >= 100) {
    throw new AdminFinancePaymentsConflictException('FINANCE.COUPON.INVALID_DISCOUNT_VALUE');
  }
  const creditMinor = computeCouponCreditMinor(discountType, discountValue, input.amountMinor, rows[0].currency || input.currency, currentDueFeeMinor);
  if (creditMinor <= 0n) {
    throw new AdminFinancePaymentsConflictException('FINANCE.COUPON.ZERO_DISCOUNT_NOT_APPLIED');
  }
  const updated = extractReturningRows(await manager.query(
    `UPDATE public.admin_coupons SET used_count = used_count + 1, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
      WHERE library_id = $1::uuid AND id = $2::uuid AND used_count < max_uses AND deleted_at IS NULL
      RETURNING id`,
    [input.libraryId, input.couponId],
  )) as Array<{ id: string }>;
  if (updated.length === 0) throw new AdminFinancePaymentsConflictException('FINANCE.COUPON.REDEMPTION_FAILED');
  return creditMinor;
}

export async function postCouponDiscountLedger(
  manager: EntityManager,
  input: AdminFinancePaymentCreateInput,
  paymentId: string,
  couponCreditMinor: bigint,
): Promise<void> {
  if (couponCreditMinor <= 0n) return;
  const journalId = randomUUID();
  await manager.query(
    `INSERT INTO public.ledger_entries
       (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
     VALUES
       ($1::uuid, $2::uuid, $7::uuid, 'PAYMENT_DISCOUNT', $8::uuid, $9::date, $3::uuid, 'COUPON_DISCOUNT_EXPENSE', 'DEBIT', $4::bigint, $5),
       ($6::uuid, $2::uuid, $7::uuid, 'PAYMENT_DISCOUNT', $8::uuid, $9::date, $3::uuid, 'ACCOUNTS_RECEIVABLE', 'CREDIT', $4::bigint, $5)`,
    [randomUUID(), input.libraryId, journalId, couponCreditMinor.toString(), input.currency, randomUUID(), input.branchId, paymentId, input.paymentDate],
  );
}

export async function reverseCouponAndLedger(
  manager: EntityManager,
  libraryId: string,
  rev: AdminPaymentDbRow,
  reversalDate?: string,
): Promise<bigint> {
  if (!rev.coupon_id) return 0n;
  await manager.query(
    `UPDATE public.admin_coupons
        SET used_count = GREATEST(0, used_count - 1),
            revision = revision + 1,
            updated_at = CURRENT_TIMESTAMP
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
    [libraryId, rev.coupon_id],
  );
  const priorRows = (await manager.query(
    `SELECT COALESCE(SUM(amount_minor_units), 0)::text AS discount_minor
       FROM public.ledger_entries
      WHERE library_id = $1::uuid AND source_type = 'PAYMENT_DISCOUNT'
        AND source_id = $2::uuid AND direction = 'DEBIT'`,
    [libraryId, rev.id],
  )) as Array<{ discount_minor?: string | null }>;
  const discountMinor = BigInt(priorRows[0]?.discount_minor ?? '0');
  if (discountMinor > 0n) {
    const journalId = randomUUID();
    const entryDate = reversalDate || String(rev.payment_date).slice(0, 10);
    await manager.query(
      `INSERT INTO public.ledger_entries
         (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES
         ($1::uuid, $2::uuid, $7::uuid, 'PAYMENT_DISCOUNT_REVERSAL', $8::uuid, $9::date, $3::uuid, 'ACCOUNTS_RECEIVABLE', 'DEBIT', $4::bigint, $5),
         ($6::uuid, $2::uuid, $7::uuid, 'PAYMENT_DISCOUNT_REVERSAL', $8::uuid, $9::date, $3::uuid, 'COUPON_DISCOUNT_EXPENSE', 'CREDIT', $4::bigint, $5)`,
      [randomUUID(), libraryId, journalId, discountMinor.toString(), rev.currency, randomUUID(), rev.branch_id, rev.id, entryDate],
    );
  }
  return discountMinor;
}
