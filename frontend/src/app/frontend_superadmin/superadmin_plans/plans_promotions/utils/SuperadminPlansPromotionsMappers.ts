import type {
  SuperadminPlansPromotionsCreatePayload,
  SuperadminPlansPromotionsItemDto,
} from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/api/superadmin_plans_promotions.api';
import type { SuperadminBillingPromoFormValues } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/schemas/SuperadminPlansPromotionsPromoSchema';
import type { SuperadminBillingPromoSample } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/types/SuperadminPlansPromotionsTypes';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/utils/SuperadminPlansPromotionsFormatters';

export function mapPromoDtoToView(dto: SuperadminPlansPromotionsItemDto, locale: string): SuperadminBillingPromoSample {
  const isPercent = dto.discountKind === 'PERCENT' || dto.discountKind === 'PERCENTAGE';
  const discountLabel = isPercent
    ? `${dto.discountPercent ?? 0}%`
    : FormatCurrency(Number(dto.discountAmountMinor ?? 0), dto.currency ?? 'INR', locale);
  return {
    id: dto.id,
    code: dto.code,
    discount: discountLabel,
    uses: dto.usesCount ?? 0,
    maxUses: dto.maxUses ?? 0,
    expiry: dto.expiresAt ? new Date(dto.expiresAt).toLocaleDateString('en-IN') : 'No Expiry',
    status: dto.active ? 'Active' : 'Expired',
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
    discountAmountMinor: isPercent ? null : String(dto.discountAmountMinor ?? '0'),
    currency: isPercent ? null : (dto.currency ?? 'INR'),
    discountPercent: isPercent ? Number(dto.discountPercent ?? 0).toFixed(4) : null,
    expiresAt: dto.expiresAt ?? null,
    maxUses: dto.maxUses ?? 1,
  };
}

export function buildPromoCreatePayload(
  values: SuperadminBillingPromoFormValues,
): SuperadminPlansPromotionsCreatePayload {
  const rawDiscount = values.discount.trim();
  const numericDiscount = Number(rawDiscount.replace(/[^0-9.]/g, '')) || 0;
  const isPercent = rawDiscount.includes('%') || numericDiscount <= 100;
  return {
    code: values.code.trim().toUpperCase(),
    description: 'Created from Superadmin Promotions console',
    active: true,
    discountKind: isPercent ? 'PERCENT' : 'FIXED',
    discountAmountMinor: isPercent ? null : String(Math.round(numericDiscount * 100)),
    currency: isPercent ? null : 'INR',
    discountPercent: isPercent ? numericDiscount.toFixed(4) : null,
    expiresAt: values.expiry ? new Date(values.expiry).toISOString() : null,
    maxUses: Number(values.maxUses) || 100,
  };
}
