// RESPONSIBILITY: Render a single promotion campaign card with distinct Active/Inactive/Expired/Exhausted badges, plan scope, and safe Edit/Toggle/Delete controls.
// FLOW: CampaignList -> SuperadminPlansPromotionsCampaignCard -> parent callbacks.
'use client';

import { Edit3, Layers, Power, Tag, Trash2 } from 'lucide-react';
import type { SuperadminPlansPromotionsItemDto } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/api/superadmin_plans_promotions.api';
import type { SuperadminBillingPromoSample } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/types/SuperadminPlansPromotionsTypes';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/utils/SuperadminPlansPromotionsFormatters';

type TranslateFn = (key: string, values?: Record<string, string | number>) => string;

interface CampaignCardProps {
  promo: SuperadminBillingPromoSample;
  dto?: SuperadminPlansPromotionsItemDto;
  planNameById: ReadonlyMap<string, string>;
  isMutating: boolean;
  locale: string;
  onOpenEdit: (dto: SuperadminPlansPromotionsItemDto) => void;
  onToggleActive: (dto: SuperadminPlansPromotionsItemDto) => void;
  onDelete: (dto: SuperadminPlansPromotionsItemDto) => void;
  tCopy: TranslateFn;
}

export default function SuperadminPlansPromotionsCampaignCard({
  promo: p,
  dto,
  planNameById,
  isMutating,
  locale,
  onOpenEdit,
  onToggleActive,
  onDelete,
  tCopy,
}: CampaignCardProps) {
  const isEnabled = dto ? dto.active : p.status === 'Active';
  const usagePercent = p.maxUses > 0 ? Math.min(100, Math.round((p.uses / p.maxUses) * 100)) : 0;
  const statusCls =
    p.status === 'Active'
      ? 'bg-success-bg text-success-text'
      : p.status === 'Inactive'
        ? 'bg-warning-bg text-warning-text'
        : 'bg-danger-bg text-danger-text';
  const statusLabel =
    p.status === 'Active' ? tCopy('COPY.ACTIVE') : p.status === 'Inactive' ? tCopy('COPY.INACTIVE') : tCopy('COPY.EXPIRED');
  const targetedIds = p.applicablePlanIds ?? [];
  const planScopeText =
    targetedIds.length === 0
      ? tCopy('COPY.PROMO_ALL_PLANS')
      : targetedIds.length === 1
        ? (planNameById.get(targetedIds[0].toLowerCase()) ?? tCopy('COPY.PROMO_SELECTED_PLANS', { count: 1 }))
        : tCopy('COPY.PROMO_SELECTED_PLANS', { count: targetedIds.length });
  const canDelete = p.uses === 0 && Boolean(dto);

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between p-4 sm:p-5 rounded-2xl border border-border bg-surface hover:bg-surface-hover motion-safe:transition-all gap-4 shadow-xs">
      <div className="flex items-start gap-4 min-w-0">
        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl border border-border shrink-0 ${statusCls}`}>
          <Tag className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-mono font-bold tracking-widest text-text-primary break-all">{p.code}</h3>
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-medium text-text-secondary">
              <Layers size={12} aria-hidden="true" />
              <span>{planScopeText}</span>
            </span>
          </div>
          <p className="text-xs text-text-secondary">
            {tCopy('COPY.DISCOUNT')}{' '}
            <strong className="text-success-text font-bold">
              {p.discountAmountMinor !== undefined && p.discountCurrencyCode
                ? `${FormatCurrency(p.discountAmountMinor, p.discountCurrencyCode, locale)} ${tCopy('COPY.FLAT_AMOUNT')}`
                : p.discount}
            </strong>{' '}
            {tCopy('COPY.EXPIRES')} <span className="font-mono text-text-primary">{p.expiry}</span>
          </p>
          {p.description && <p className="text-xs text-text-secondary break-words">{p.description}</p>}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 w-full lg:w-auto">
        <div className="text-left lg:text-right">
          <p className="text-xs font-bold text-text-primary">
            {p.uses}{' '}
            <span className="text-text-secondary font-normal">
              / {p.maxUses > 0 ? p.maxUses : tCopy('COPY.PROMO_UNLIMITED')} {tCopy('COPY.USES')}
            </span>
          </p>
          <progress
            max={100}
            value={usagePercent}
            aria-label={tCopy('COPY.PROMO_CODE_USAGE_ARIA_LABEL', { code: p.code })}
            className="w-28 h-2 mt-2 overflow-hidden rounded-full accent-success"
          />
        </div>
        <span className={`inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold ${statusCls}`}>
          {statusLabel}
        </span>
        {p.isExhausted && (
          <span className="inline-flex items-center rounded-full border border-warning-border bg-warning-bg px-2.5 py-1 text-xs font-semibold text-warning-text">
            {tCopy('COPY.PROMO_BADGE_EXHAUSTED')}
          </span>
        )}
        <button
          type="button"
          disabled={isMutating || !dto}
          onClick={() => dto && onOpenEdit(dto)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-primary-subtle px-3 py-1.5 text-xs font-semibold text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer"
        >
          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{tCopy('COPY.PROMO_BTN_EDIT')}</span>
        </button>
        <button
          type="button"
          disabled={isMutating || !dto}
          onClick={() => dto && onToggleActive(dto)}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer ${
            isEnabled ? 'bg-warning-bg text-warning-text hover:bg-surface-hover' : 'bg-success-bg text-success-text hover:bg-surface-hover'
          }`}
        >
          <Power className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isEnabled ? tCopy('COPY.PROMO_BTN_DEACTIVATE') : tCopy('COPY.PROMO_BTN_ACTIVATE')}</span>
        </button>
        <button
          type="button"
          disabled={isMutating || !canDelete}
          onClick={() => dto && canDelete && onDelete(dto)}
          title={p.uses > 0 ? tCopy('COPY.PROMO_DELETE_USED_HINT') : tCopy('COPY.PROMO_BTN_DELETE')}
          aria-label={`${tCopy('COPY.PROMO_BTN_DELETE')} ${p.code}`}
          data-testid={`superadmin_plans_promotions-delete-${p.code}`}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-danger-border bg-danger-bg px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-danger hover:text-on-danger motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{tCopy('COPY.PROMO_BTN_DELETE')}</span>
        </button>
      </div>
    </div>
  );
}
