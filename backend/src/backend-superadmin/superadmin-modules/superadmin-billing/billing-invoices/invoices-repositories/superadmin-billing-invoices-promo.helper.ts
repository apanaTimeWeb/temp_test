// RESPONSIBILITY: Atomic promo code validation, BigInt minor-unit discount calculation, and append-only redemption helper inside billing-invoices.
// FLOW: saveInvoiceWithAuditAndOutboxTx -> superadmin-billing-invoices-promo.helper.ts -> PostgreSQL (superadmin_saas_promotions, superadmin_plans_promotion_redemptions)

import { randomUUID } from 'node:crypto';

import { computeGstSplit } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-read-model.domain.js';
import {
  SuperadminBillingInvoicesConflictException,
  SuperadminBillingInvoicesValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-exceptions/superadmin-billing-invoices-exceptions.js';
import {
  UUID_V4_REGEX,
  type QueryableManager,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.helpers.js';
import type { SuperadminBillingInvoiceRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

interface PromotionRow {
  id: string;
  code: string;
  active: boolean;
  discount_kind: string;
  discount_amount_minor: string | number | null;
  discount_percent: string | number | null;
  expires_at: Date | string | null;
  max_uses: number | null;
}

export async function applyPromoCodeInTx(
  manager: QueryableManager,
  record: SuperadminBillingInvoiceRecord,
): Promise<{ record: SuperadminBillingInvoiceRecord; promotionId: string; code: string; discountMinor: bigint } | null> {
  const rawCode = record.promoCode?.trim().toUpperCase();
  if (!rawCode) return null;

  const promoRows = (await manager.query(
    `SELECT id, code, active, discount_kind, discount_amount_minor, discount_percent, expires_at, max_uses
       FROM public.superadmin_saas_promotions
      WHERE UPPER(code) = UPPER($1) AND deleted_at IS NULL
      FOR UPDATE`,
    [rawCode],
  )) as PromotionRow[];
  const promo = promoRows[0];
  if (!promo || !promo.active) {
    throw new SuperadminBillingInvoicesValidationException(`BILLING.INVOICES.PROMO_INVALID:${rawCode}`);
  }
  if (promo.expires_at && new Date(promo.expires_at).getTime() <= Date.now()) {
    throw new SuperadminBillingInvoicesValidationException(`BILLING.INVOICES.PROMO_EXPIRED:${rawCode}`);
  }
  if (promo.max_uses !== null && promo.max_uses !== undefined) {
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS cnt FROM public.superadmin_plans_promotion_redemptions WHERE promotion_id = $1::uuid`,
      [promo.id],
    )) as Array<{ cnt: number }>;
    if (Number(countRows[0]?.cnt ?? 0) >= Number(promo.max_uses)) {
      throw new SuperadminBillingInvoicesConflictException(`BILLING.INVOICES.PROMO_EXHAUSTED:${rawCode}`);
    }
  }

  const subtotalMinor = BigInt(Math.round(Number(record.subtotal ?? 0) * 100));
  const kind = String(promo.discount_kind ?? '').toUpperCase();
  let promoDiscountMinor = 0n;
  if (kind === 'PERCENT' && promo.discount_percent !== null) {
    const bps = BigInt(Math.round(Number(promo.discount_percent) * 100));
    promoDiscountMinor = (subtotalMinor * bps + 5000n) / 10000n;
  } else if (promo.discount_amount_minor !== null) {
    promoDiscountMinor = BigInt(promo.discount_amount_minor);
  }
  if (promoDiscountMinor < 0n) promoDiscountMinor = 0n;
  if (promoDiscountMinor > subtotalMinor) promoDiscountMinor = subtotalMinor;

  const manualDiscountMinor = BigInt(Math.round(Number(record.discount ?? 0) * 100));
  const combinedMinor = manualDiscountMinor + promoDiscountMinor;
  const finalDiscountMinor = combinedMinor > subtotalMinor ? subtotalMinor : combinedMinor;
  const finalDiscount = Number(finalDiscountMinor) / 100;

  const tax = computeGstSplit({
    subtotal: record.subtotal,
    discount: finalDiscount,
    taxType: record.taxType,
  });

  if (UUID_V4_REGEX.test(record.libraryId)) {
    const idempKey = UUID_V4_REGEX.test(record.id) ? record.id : randomUUID();
    await manager.query(
      `INSERT INTO public.superadmin_plans_promotion_redemptions (id, promotion_id, library_id, subscription_id, redeemed_at, idempotency_key)
       VALUES ($1::uuid, $2::uuid, $3::uuid, NULL, CURRENT_TIMESTAMP, $4::uuid)
       ON CONFLICT (library_id, idempotency_key) DO NOTHING`,
      [randomUUID(), promo.id, record.libraryId, idempKey],
    );
  }

  return {
    promotionId: promo.id,
    code: promo.code,
    discountMinor: promoDiscountMinor,
    record: Object.freeze({
      ...record,
      promoCode: promo.code,
      discount: finalDiscount,
      cgst: tax.cgst,
      sgst: tax.sgst,
      igst: tax.igst,
      amount: tax.totalAmount,
      balanceDue: record.paidAmount > 0 ? Math.max(0, tax.totalAmount - record.paidAmount) : tax.totalAmount,
    }),
  };
}
