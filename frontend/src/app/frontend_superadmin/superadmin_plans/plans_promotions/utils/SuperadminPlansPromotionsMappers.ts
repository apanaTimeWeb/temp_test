// RESPONSIBILITY: Map between backend promotion DTOs and frontend form/view models with strict backend contract parity.
// FLOW: Hooks/API -> SuperadminPlansPromotionsMappers -> DTO payload or localized view record.

import type {
  SuperadminPlansPromotionsCreatePayload,
  SuperadminPlansPromotionsItemDto,
} from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/api/superadmin_plans_promotions.api';
import type { SuperadminBillingPromoFormValues } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/schemas/SuperadminPlansPromotionsPromoSchema';
import type { SuperadminBillingPromoSample } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/types/SuperadminPlansPromotionsTypes';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/utils/SuperadminPlansPromotionsFormatters';

function formatPercentDisplay(rawPercent: string | number | null): string {
  const num = Number(rawPercent ?? 0);
  if (!Number.isFinite(num)) return '0%';
  return `${Number(num.toFixed(2))}%`;
}

function clampPercentInt(raw: string | number | null): number {
  const num = Number(raw ?? 0);
  if (!Number.isFinite(num)) return 1;
  return Math.min(100, Math.max(1, Math.round(num)));
}

function clampMaxUses(raw: number | null | undefined): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 100;
  return Math.min(1_000_000, Math.max(1, Math.round(raw)));
}

export function mapPromoDtoToView(
  dto: SuperadminPlansPromotionsItemDto,
  locale: string,
  noExpiryLabel = '—',
): SuperadminBillingPromoSample {
  const isPercent = dto.discountKind === 'PERCENT' || dto.discountKind === 'PERCENTAGE';
  const minorNum = dto.discountAmountMinor !== null ? Number(dto.discountAmountMinor) : NaN;
  const currencyCode = dto.currency ?? 'INR';
  const discountLabel = isPercent
    ? formatPercentDisplay(dto.discountPercent)
    : FormatCurrency(Number.isFinite(minorNum) ? minorNum : 0, currencyCode, locale);

  const isExpiredByDate =
    Boolean(dto.expiresAt) && Number.isFinite(Date.parse(String(dto.expiresAt)))
      ? Date.parse(String(dto.expiresAt)) <= Date.now()
      : false;

  const formattedExpiry =
    dto.expiresAt && !Number.isNaN(Date.parse(dto.expiresAt))
      ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(dto.expiresAt))
      : noExpiryLabel;

  return {
    id: dto.id,
    code: dto.code,
    discount: discountLabel,
    ...(!isPercent && Number.isSafeInteger(minorNum)
      ? { discountAmountMinor: minorNum, discountCurrencyCode: currencyCode }
      : {}),
    uses: dto.usesCount ?? 0,
    maxUses: dto.maxUses ?? 0,
    expiry: formattedExpiry,
    status: dto.active && !isExpiredByDate ? 'Active' : 'Expired',
  };
}

export function mapPromoDtoToFormValues(dto: SuperadminPlansPromotionsItemDto): SuperadminBillingPromoFormValues {
  const isPercent = dto.discountKind === 'PERCENT' || dto.discountKind === 'PERCENTAGE';
  const discount = isPercent
    ? `${clampPercentInt(dto.discountPercent)}%`
    : `${Math.max(1, Math.round(Number(dto.discountAmountMinor ?? 0) / 100))} flat`;
  const expiry = dto.expiresAt ? String(dto.expiresAt).slice(0, 10) : '';
  return {
    code: dto.code,
    discount,
    expiry,
    maxUses: clampMaxUses(dto.maxUses),
  };
}

export function buildPromoTogglePayload(
  dto: SuperadminPlansPromotionsItemDto,
  nextActive: boolean,
): SuperadminPlansPromotionsCreatePayload {
  const isPercent = dto.discountKind === 'PERCENT' || dto.discountKind === 'PERCENTAGE';
  return {
    code: dto.code,
    description: dto.description ?? null,
    active: nextActive,
    discountKind: isPercent ? 'PERCENT' : 'FIXED',
    discountAmountMinor: isPercent ? null : String(dto.discountAmountMinor ?? '100'),
    currency: isPercent ? null : (dto.currency ?? 'INR'),
    discountPercent: isPercent ? clampPercentInt(dto.discountPercent) : null,
    expiresAt: dto.expiresAt ?? null,
    maxUses: clampMaxUses(dto.maxUses),
  };
}

export function buildPromoCreatePayload(
  values: SuperadminBillingPromoFormValues,
  existing?: SuperadminPlansPromotionsItemDto | null,
): SuperadminPlansPromotionsCreatePayload {
  const rawDiscount = values.discount.trim();
  const isPercent = rawDiscount.includes('%');
  const numericDiscount = Number(rawDiscount.replace(/[^0-9.]/g, '')) || 0;
  const fixedMinor = Math.max(1, Math.round(numericDiscount * 100));
  const normalizedExpiry = values.expiry ? `${values.expiry}T23:59:59.000Z` : null;

  return {
    code: values.code.trim().toUpperCase(),
    description: existing?.description ?? null,
    active: existing ? existing.active : true,
    discountKind: isPercent ? 'PERCENT' : 'FIXED',
    discountAmountMinor: isPercent ? null : String(fixedMinor),
    currency: isPercent ? null : (existing?.currency ?? 'INR'),
    discountPercent: isPercent ? clampPercentInt(numericDiscount) : null,
    expiresAt: normalizedExpiry,
    maxUses: clampMaxUses(Number(values.maxUses)),
  };
}
