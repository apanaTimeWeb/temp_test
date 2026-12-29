// RESPONSIBILITY: Atomic promo code validation, BigInt minor-unit discount calculation, and append-only redemption helper inside billing-invoices.
// FLOW: saveInvoiceWithAuditAndOutboxTx -> superadmin-billing-invoices-promo.helper.ts -> PostgreSQL (superadmin_saas_promotions, superadmin_plans_promotion_redemptions)

import { createHash, randomUUID } from 'node:crypto';

import {
  computeGstSplit,
  fromMinorPaise,
  subtractAmountsExact,
  toMinorPaise,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-read-model.domain.js';
import {
  SuperadminBillingInvoicesConflictException,
  SuperadminBillingInvoicesValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-exceptions/superadmin-billing-invoices-exceptions.js';
import {
  UUID_V4_REGEX,
  type QueryableManager,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.helpers.js';
import type { SuperadminBillingInvoiceRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

const UUID_ANY_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface GstTaxRates {
  readonly cgstRate?: number;
  readonly sgstRate?: number;
  readonly igstRate?: number;
}

const parseGstRate = (raw: unknown): number | undefined => {
  const cleaned = typeof raw === 'string' ? raw.trim() : raw;
  if (cleaned === null || cleaned === undefined || cleaned === '') return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 && n <= 50 ? n : undefined;
};

const isMissingTableError = (err: unknown): boolean => {
  const obj = err && typeof err === 'object' ? (err as { code?: unknown; driverError?: { code?: unknown } }) : null;
  return (obj?.code ?? obj?.driverError?.code) === '42P01';
};

export async function loadGstTaxRates(manager: QueryableManager): Promise<GstTaxRates> {
  try {
    const rows = (await manager.query(
      `SELECT gst_tax_config->>'cgstRate' AS cgst_rate,
              gst_tax_config->>'sgstRate' AS sgst_rate,
              gst_tax_config->>'igstRate' AS igst_rate
         FROM public.superadmin_settings_general_records
        WHERE deleted_at IS NULL
        ORDER BY updated_at DESC NULLS LAST, settings_key DESC
        LIMIT 1`,
    )) as Array<{ cgst_rate?: string | null; sgst_rate?: string | null; igst_rate?: string | null }>;
    const row = rows[0];
    if (!row) return {};
    const cgstRate = parseGstRate(row.cgst_rate);
    const sgstRate = parseGstRate(row.sgst_rate);
    const igstRate = parseGstRate(row.igst_rate);
    return {
      ...(cgstRate !== undefined ? { cgstRate } : {}),
      ...(sgstRate !== undefined ? { sgstRate } : {}),
      ...(igstRate !== undefined ? { igstRate } : {}),
    };
  } catch (err) {
    if (isMissingTableError(err)) return {};
    throw err;
  }
}

function toDeterministicUuid(seed: string): string {
  const hex = createHash('sha256').update(`billing-promo-idemp:${seed}`).digest('hex');
  const variant = ((parseInt(hex[16] ?? '8', 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

interface PromotionRow {
  id: string;
  code: string;
  active: boolean;
  discount_kind: string;
  discount_amount_minor: string | number | null;
  discount_percent: string | number | null;
  currency: string | null;
  applicable_plan_ids: string[] | null;
  expires_at: Date | string | null;
  max_uses: number | null;
}

export async function applyPromoCodeInTx(
  manager: QueryableManager,
  record: SuperadminBillingInvoiceRecord,
  options?: { readonly planId?: string; readonly expectedCurrency?: string },
): Promise<{ record: SuperadminBillingInvoiceRecord; promotionId: string; code: string; discountMinor: bigint } | null> {
  const rawCode = record.promoCode?.trim().toUpperCase();
  if (!rawCode) return null;

  if (!UUID_ANY_REGEX.test(String(record.libraryId ?? '').trim())) {
    throw new SuperadminBillingInvoicesValidationException('BILLING.INVOICES.PROMO_LIBRARY_ID_REQUIRED');
  }

  const promoRows = (await manager.query(
    `SELECT id, code, active, discount_kind, discount_amount_minor, discount_percent, currency, applicable_plan_ids, expires_at, max_uses
       FROM public.superadmin_saas_promotions
      WHERE UPPER(BTRIM(code)) = UPPER(BTRIM($1)) AND deleted_at IS NULL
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
  const kind = String(promo.discount_kind ?? '').toUpperCase();
  const expectedCurrency = options?.expectedCurrency?.trim().toUpperCase() || 'INR';
  const promoCurrency = promo.currency?.trim().toUpperCase() || 'INR';
  if (kind === 'FIXED' && promoCurrency !== expectedCurrency) {
    throw new SuperadminBillingInvoicesValidationException(`BILLING.INVOICES.PROMO_CURRENCY_MISMATCH:${rawCode}`);
  }
  const targeted = Array.isArray(promo.applicable_plan_ids)
    ? promo.applicable_plan_ids.map((id) => String(id).trim().toLowerCase()).filter(Boolean)
    : [];
  if (targeted.length > 0) {
    const explicitPlanId = options?.planId?.trim().toLowerCase();
    let matchedPlanId = explicitPlanId && UUID_ANY_REGEX.test(explicitPlanId) ? explicitPlanId : undefined;
    if (!matchedPlanId) {
      const planName = record.planName?.trim() ?? '';
      const planRows = planName
        ? ((await manager.query(
            `SELECT id::text AS id FROM public.superadmin_saas_plans WHERE LOWER(BTRIM(name)) = LOWER(BTRIM($1)) AND deleted_at IS NULL LIMIT 1`,
            [planName],
          )) as Array<{ id?: string }>)
        : [];
      matchedPlanId = planRows[0]?.id?.toLowerCase();
    }
    if (!matchedPlanId || !targeted.includes(matchedPlanId)) {
      throw new SuperadminBillingInvoicesValidationException(`BILLING.INVOICES.PROMO_PLAN_NOT_ELIGIBLE:${rawCode}`);
    }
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

  const subtotalMinor = toMinorPaise(Number(record.subtotal ?? 0));
  let promoDiscountMinor = 0n;
  if (kind === 'PERCENT' && promo.discount_percent !== null) {
    const fixedPct = Math.max(0, Math.min(100, Number(promo.discount_percent))).toFixed(4);
    const [intPart = '0', fracPart = '0000'] = fixedPct.split('.');
    const num = BigInt(`${intPart}${fracPart}`);
    promoDiscountMinor = (subtotalMinor * num + 500_000n) / 1_000_000n;
  } else if (promo.discount_amount_minor !== null) {
    promoDiscountMinor = BigInt(promo.discount_amount_minor);
  }
  if (promoDiscountMinor < 0n) promoDiscountMinor = 0n;
  if (promoDiscountMinor > subtotalMinor) promoDiscountMinor = subtotalMinor;

  const manualDiscountMinor = toMinorPaise(Number(record.discount ?? 0));
  const combinedMinor = manualDiscountMinor + promoDiscountMinor;
  const finalDiscountMinor = combinedMinor > subtotalMinor ? subtotalMinor : combinedMinor;
  const finalDiscount = fromMinorPaise(finalDiscountMinor);

  const gstRates = await loadGstTaxRates(manager);
  const tax = computeGstSplit({
    subtotal: record.subtotal,
    discount: finalDiscount,
    taxType: record.taxType,
    ...gstRates,
  });

  const idempKey = UUID_V4_REGEX.test(record.id) ? record.id : toDeterministicUuid(record.id);
  await manager.query(
    `INSERT INTO public.superadmin_plans_promotion_redemptions (id, promotion_id, library_id, subscription_id, redeemed_at, idempotency_key)
     VALUES ($1::uuid, $2::uuid, $3::uuid, NULL, CURRENT_TIMESTAMP, $4::uuid)
     ON CONFLICT (library_id, idempotency_key) DO NOTHING`,
    [randomUUID(), promo.id, record.libraryId.trim(), idempKey],
  );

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
      balanceDue: record.paidAmount > 0 ? subtractAmountsExact(tax.totalAmount, record.paidAmount) : tax.totalAmount,
    }),
  };
}
