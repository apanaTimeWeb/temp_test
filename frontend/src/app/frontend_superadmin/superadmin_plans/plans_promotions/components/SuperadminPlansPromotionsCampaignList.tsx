// RESPONSIBILITY: Render localized promotional campaigns filter bar, cards with semantic <progress>, actions, and server pagination.
// FLOW: PageClient -> SuperadminPlansPromotionsCampaignList -> filter/edit/toggle/pagination callbacks.
'use client';

import { Edit3, Power, Search, Tag } from 'lucide-react';
import type { SuperadminPlansPromotionsItemDto } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/api/superadmin_plans_promotions.api';
import SuperadminPlansPromotionsEmptyState from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/components/SuperadminPlansPromotionsEmptyState';
import type { PromotionsStatusFilter } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/hooks/useSuperadminPlansPromotionsUrlState';
import type { PromotionsPaginationMeta } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/schemas/SuperadminPlansPromotionsPromoSchema';
import type { SuperadminBillingPromoSample } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/types/SuperadminPlansPromotionsTypes';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/utils/SuperadminPlansPromotionsFormatters';

type TranslateFn = (key: string, values?: Record<string, string | number>) => string;
const STATUS_FILTERS: readonly PromotionsStatusFilter[] = ['ALL', 'Active', 'Expired'];

interface SuperadminPlansPromotionsCampaignListProps {
  promos: readonly SuperadminBillingPromoSample[];
  rawPromoById: ReadonlyMap<string, SuperadminPlansPromotionsItemDto>;
  meta: PromotionsPaginationMeta;
  page: number;
  setPage: (updater: (prev: number) => number) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  statusFilter: PromotionsStatusFilter;
  setStatusFilter: (status: PromotionsStatusFilter) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  isUpdating: boolean;
  onOpenEdit: (dto: SuperadminPlansPromotionsItemDto) => void;
  onToggleActive: (dto: SuperadminPlansPromotionsItemDto) => void;
  locale: string;
  tCopy: TranslateFn;
}

export default function SuperadminPlansPromotionsCampaignList({
  promos,
  rawPromoById,
  meta,
  page,
  setPage,
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  hasActiveFilters,
  onResetFilters,
  isUpdating,
  onOpenEdit,
  onToggleActive,
  locale,
  tCopy,
}: SuperadminPlansPromotionsCampaignListProps) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-success-bg text-success-text">
            <Tag size={16} aria-hidden="true" />
          </div>
          <span className="font-semibold text-text-primary">{tCopy('COPY.PROMO_LIST_HEADING')}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
            <input
              type="search"
              maxLength={64}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tCopy('COPY.PROMO_SEARCH_PLACEHOLDER')}
              aria-label={tCopy('COPY.PROMO_SEARCH_ARIA')}
              className="min-h-11 rounded-xl border border-border bg-input pl-8 pr-3 py-1.5 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={statusFilter === status}
              onClick={() => setStatusFilter(status)}
              className={`min-h-11 rounded-lg px-3 py-1.5 text-xs font-semibold border cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                statusFilter === status
                  ? 'bg-primary text-on-primary border-border-focus'
                  : 'bg-surface text-text-secondary border-border hover:text-text-primary'
              }`}
            >
              {status === 'ALL'
                ? tCopy('COPY.PROMO_FILTER_ALL')
                : status === 'Active'
                  ? tCopy('COPY.ACTIVE')
                  : tCopy('COPY.EXPIRED')}
            </button>
          ))}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="min-h-11 rounded-lg px-3 py-1.5 text-xs font-semibold border border-danger-border bg-danger-bg text-danger-text hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {tCopy('COPY.PROMO_FILTER_RESET')}
            </button>
          )}
          <span className="text-xs font-semibold text-text-secondary pl-1">
            {tCopy('COPY.PROMO_SHOWN_COUNT', { count: promos.length })}
          </span>
        </div>
      </div>

      <div className="grid gap-4">
        {promos.length === 0 ? (
          <div className="py-8 text-center">
            <SuperadminPlansPromotionsEmptyState />
          </div>
        ) : (
          promos.map((p) => {
            const isActive = p.status === 'Active';
            const usagePercent = p.maxUses > 0 ? Math.min(100, Math.round((p.uses / p.maxUses) * 100)) : 0;
            return (
              <div
                key={p.id}
                className="flex flex-col md:flex-row md:items-center justify-between p-4 sm:p-5 rounded-2xl border border-border bg-surface hover:bg-surface-hover motion-safe:transition-all gap-4 shadow-xs"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-success-bg text-success-text shrink-0">
                    <Tag className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-lg font-mono font-bold tracking-widest text-text-primary truncate">{p.code}</h3>
                    <p className="text-xs text-text-secondary mt-1">
                      {tCopy('COPY.DISCOUNT')}{' '}
                      <strong className="text-success-text font-bold">
                        {p.discountAmountMinor !== undefined && p.discountCurrencyCode
                          ? `${FormatCurrency(p.discountAmountMinor, p.discountCurrencyCode, locale)} ${tCopy('COPY.FLAT_AMOUNT')}`
                          : p.discount}
                      </strong>{' '}
                      {tCopy('COPY.EXPIRES')} <span className="font-mono text-text-primary">{p.expiry}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 sm:gap-4 w-full md:w-auto">
                  <div className="text-left md:text-right">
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
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold ${
                      isActive ? 'bg-success-bg text-success-text' : 'bg-danger-bg text-danger-text'
                    }`}
                  >
                    {isActive ? tCopy('COPY.ACTIVE') : tCopy('COPY.EXPIRED')}
                  </span>
                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => {
                      const dto = rawPromoById.get(p.id);
                      if (dto) onOpenEdit(dto);
                    }}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-primary-subtle px-3 py-1.5 text-xs font-semibold text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tCopy('COPY.PROMO_BTN_EDIT')}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => {
                      const dto = rawPromoById.get(p.id);
                      if (dto) onToggleActive(dto);
                    }}
                    className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer ${
                      isActive ? 'bg-danger-bg text-danger-text hover:bg-surface-hover' : 'bg-success-bg text-success-text hover:bg-surface-hover'
                    }`}
                  >
                    <Power className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isActive ? tCopy('COPY.PROMO_BTN_DEACTIVATE') : tCopy('COPY.PROMO_BTN_ACTIVATE')}</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {meta.total > 0 && (
        <nav aria-label={tCopy('COPY.TABLE_PAGINATION')} className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-text-secondary">
          <span>
            {tCopy('COPY.PROMO_PAGINATION_SUMMARY', {
              page: meta.page,
              totalPages: Math.max(1, meta.totalPages),
              total: meta.total,
            })}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!meta.hasPrevPage || page <= 1}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              className="min-h-11 rounded-lg border border-border bg-surface px-3.5 py-2 font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {tCopy('COPY.TABLE_PREVIOUS')}
            </button>
            <button
              type="button"
              disabled={!meta.hasNextPage}
              onClick={() => setPage((prev) => prev + 1)}
              className="min-h-11 rounded-lg border border-border bg-surface px-3.5 py-2 font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {tCopy('COPY.TABLE_NEXT')}
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
