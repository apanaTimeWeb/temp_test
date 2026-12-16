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

export function mapPromoDtoToView(dto: SuperadminPlansPromotionsItemDto, locale: string): SuperadminBillingPromoSample {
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

  return {
    id: dto.id,
    code: dto.code,
    discount: discountLabel,
    ...(!isPercent && Number.isSafeInteger(minorNum)
      ? { discountAmountMinor: minorNum, discountCurrencyCode: currencyCode }
      : {}),
    uses: dto.usesCount ?? 0,
    maxUses: dto.maxUses ?? 0,
    expiry: dto.expiresAt ? new Date(dto.expiresAt).toLocaleDateString('en-IN') : 'No Expiry',
    status: dto.active && !isExpiredByDate ? 'Active' : 'Expired',
  };
}

export function mapPromoDtoToFormValues(dto: SuperadminPlansPromotionsItemDto): SuperadminBillingPromoFormValues {
  const isPercent = dto.discountKind === 'PERCENT' || dto.discountKind === 'PERCENTAGE';
  const discount = isPercent
    ? `${Number(Number(dto.discountPercent ?? 0).toFixed(2))}%`
    : `${Math.max(1, Math.round(Number(dto.discountAmountMinor ?? 0) / 100))} flat`;
  const expiry = dto.expiresAt ? String(dto.expiresAt).slice(0, 10) : '';
  return {
    code: dto.code,
    discount,
    expiry,
    maxUses: dto.maxUses ?? 100,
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
    discountPercent: isPercent ? Number(dto.discountPercent ?? 0).toFixed(4) : null,
    expiresAt: dto.expiresAt ?? null,
    maxUses: dto.maxUses ?? null,
  };
}

export function buildPromoCreatePayload(
  values: SuperadminBillingPromoFormValues,
  existing?: SuperadminPlansPromotionsItemDto | null,
): SuperadminPlansPromotionsCreatePayload {
  const rawDiscount = values.discount.trim();
  const isPercent = rawDiscount.includes('%');
  const numericDiscount = Number(rawDiscount.replace(/[^0-9.]/g, '')) || 0;
  const clampedPercent = Math.min(100, Math.max(0.0001, numericDiscount));
  const fixedMinor = Math.max(1, Math.round(numericDiscount * 100));
  const normalizedExpiry = values.expiry ? `${values.expiry}T23:59:59.000Z` : null;

  return {
    code: values.code.trim().toUpperCase(),
    description: existing?.description ?? 'Managed from Superadmin Promotions console',
    active: existing ? existing.active : true,
    discountKind: isPercent ? 'PERCENT' : 'FIXED',
    discountAmountMinor: isPercent ? null : String(fixedMinor),
    currency: isPercent ? null : (existing?.currency ?? 'INR'),
    discountPercent: isPercent ? clampedPercent.toFixed(4) : null,
    expiresAt: normalizedExpiry,
    maxUses: Number(values.maxUses) || 100,
  };
}
