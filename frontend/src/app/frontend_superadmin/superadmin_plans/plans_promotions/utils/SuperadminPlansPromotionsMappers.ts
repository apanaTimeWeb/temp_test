// RESPONSIBILITY: Map strictly between backend promotion DTOs (4-decimal percent strings, minor units, plan UUIDs) and FE form/view models.
// FLOW: Hooks/API -> SuperadminPlansPromotionsMappers -> wire payload or localized view record.

import type { SuperadminPlansPromotionsCreatePayload, SuperadminPlansPromotionsItemDto } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/api/superadmin_plans_promotions.api';
import type { SuperadminBillingPromoFormValues } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/schemas/SuperadminPlansPromotionsPromoSchema';
import type { PromotionUiStatus, SuperadminBillingPromoSample } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/types/SuperadminPlansPromotionsTypes';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/utils/SuperadminPlansPromotionsFormatters';

export function formatPercentWire(raw: string | number | null | undefined): string {
  const num = Number(raw ?? 0);
  return !Number.isFinite(num) || num <= 0 ? '0.0100' : Math.min(100, Math.max(0.0001, num)).toFixed(4);
}
function formatPercentDisplay(raw: string | number | null): string {
  const num = Number(raw ?? 0);
  return Number.isFinite(num) ? `${Number(num.toFixed(2))}%` : '0%';
}
function parseMajorToMinorString(raw: string): string {
  const [whole = '0', frac = ''] = raw.trim().split('.');
  const minor = BigInt(whole || '0') * 100n + BigInt((frac + '00').slice(0, 2) || '0');
  return minor > 0n ? minor.toString() : '1';
}
function formatMinorToMajorInput(rawMinor: string | null): string {
  if (!rawMinor || !/^\d+$/.test(rawMinor)) return '';
  const minor = BigInt(rawMinor), frac = (minor % 100n).toString().padStart(2, '0').replace(/0+$/, '');
  return frac ? `${minor / 100n}.${frac}` : (minor / 100n).toString();
}
function clampMaxUses(raw: number | null | undefined): number {
  return typeof raw === 'number' && Number.isFinite(raw) ? Math.min(1_000_000, Math.max(1, Math.round(raw))) : 100;
}

export function mapPromoDtoToView(dto: SuperadminPlansPromotionsItemDto, locale: string, noExpiryLabel = '—'): SuperadminBillingPromoSample {
  const isPercent = dto.discountKind === 'PERCENT' || dto.discountKind === 'PERCENTAGE';
  const minorNum = dto.discountAmountMinor !== null ? Number(dto.discountAmountMinor) : NaN;
  const currencyCode = dto.currency ?? 'INR';
  const discount = isPercent ? formatPercentDisplay(dto.discountPercent) : FormatCurrency(Number.isFinite(minorNum) ? minorNum : 0, currencyCode, locale);
  const expiredByDate = Boolean(dto.expiresAt) && Number.isFinite(Date.parse(String(dto.expiresAt))) ? Date.parse(String(dto.expiresAt)) <= Date.now() : false;
  const expiry = dto.expiresAt && !Number.isNaN(Date.parse(dto.expiresAt)) ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(dto.expiresAt)) : noExpiryLabel;
  const uses = dto.usesCount ?? 0, maxUses = dto.maxUses ?? 0;
  const status: PromotionUiStatus = !dto.active ? 'Inactive' : expiredByDate ? 'Expired' : 'Active';
  return {
    id: dto.id, code: dto.code, description: dto.description ?? null, discount,
    ...(!isPercent && Number.isSafeInteger(minorNum) ? { discountAmountMinor: minorNum, discountCurrencyCode: currencyCode } : {}),
    uses, maxUses, isExhausted: maxUses > 0 && uses >= maxUses, applicablePlanIds: dto.applicablePlanIds ?? null, expiry, status,
  };
}

export function mapPromoDtoToFormValues(dto: SuperadminPlansPromotionsItemDto): SuperadminBillingPromoFormValues {
  const isPercent = dto.discountKind === 'PERCENT' || dto.discountKind === 'PERCENTAGE';
  return {
    code: dto.code, discountKind: isPercent ? 'PERCENT' : 'FIXED',
    discountValue: isPercent ? String(Number(Number(dto.discountPercent ?? 0).toFixed(2)) || '') : formatMinorToMajorInput(dto.discountAmountMinor),
    description: dto.description ?? '', expiry: dto.expiresAt ? String(dto.expiresAt).slice(0, 10) : '',
    maxUses: clampMaxUses(dto.maxUses), applicablePlanIds: dto.applicablePlanIds ? [...dto.applicablePlanIds] : [],
  };
}

export function buildPromoTogglePayload(dto: SuperadminPlansPromotionsItemDto, nextActive: boolean): SuperadminPlansPromotionsCreatePayload {
  const isPercent = dto.discountKind === 'PERCENT' || dto.discountKind === 'PERCENTAGE';
  return {
    code: dto.code, description: dto.description ?? null, active: nextActive, discountKind: isPercent ? 'PERCENT' : 'FIXED',
    discountAmountMinor: isPercent ? null : String(dto.discountAmountMinor ?? '100'), currency: isPercent ? null : (dto.currency ?? 'INR'),
    discountPercent: isPercent ? formatPercentWire(dto.discountPercent) : null, expiresAt: dto.expiresAt ?? null,
    maxUses: dto.maxUses !== null && dto.maxUses !== undefined ? dto.maxUses : 100,
    applicablePlanIds: dto.applicablePlanIds && dto.applicablePlanIds.length > 0 ? [...dto.applicablePlanIds] : null,
  };
}

export function buildPromoCreatePayload(values: SuperadminBillingPromoFormValues, existing?: SuperadminPlansPromotionsItemDto | null): SuperadminPlansPromotionsCreatePayload {
  const isPercent = values.discountKind === 'PERCENT', description = values.description.trim(), expiry = values.expiry.trim();
  const planIds = [...new Set(values.applicablePlanIds.map((id) => id.toLowerCase()))].sort();
  return {
    code: values.code.trim().toUpperCase(), description: description || null, active: existing ? existing.active : true,
    discountKind: isPercent ? 'PERCENT' : 'FIXED', discountAmountMinor: isPercent ? null : parseMajorToMinorString(values.discountValue),
    currency: isPercent ? null : (existing?.currency ?? 'INR'), discountPercent: isPercent ? formatPercentWire(values.discountValue) : null,
    expiresAt: expiry ? `${expiry}T23:59:59.000Z` : null, maxUses: clampMaxUses(Number(values.maxUses)),
    applicablePlanIds: planIds.length > 0 ? planIds : null,
  };
}
