// RESPONSIBILITY: Render promotional campaigns filter bar (All/Active/Inactive/Expired), cards, and server pagination.
// FLOW: PageClient -> SuperadminPlansPromotionsCampaignList -> CampaignCard + pagination callbacks.
'use client';

import { Search, Tag } from 'lucide-react';
import type { SuperadminPlansPromotionsItemDto } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/api/superadmin_plans_promotions.api';
import SuperadminPlansPromotionsCampaignCard from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/components/SuperadminPlansPromotionsCampaignCard';
import SuperadminPlansPromotionsEmptyState from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/components/SuperadminPlansPromotionsEmptyState';
import type { PromotionsStatusFilter } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/hooks/useSuperadminPlansPromotionsUrlState';
import type { PromotionsPaginationMeta } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/schemas/SuperadminPlansPromotionsPromoSchema';
import type { SuperadminBillingPromoSample } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/types/SuperadminPlansPromotionsTypes';

type TranslateFn = (key: string, values?: Record<string, string | number>) => string;
const STATUS_FILTERS: readonly PromotionsStatusFilter[] = ['ALL', 'Active', 'Inactive', 'Expired'];

interface SuperadminPlansPromotionsCampaignListProps {
  promos: readonly SuperadminBillingPromoSample[];
  rawPromoById: ReadonlyMap<string, SuperadminPlansPromotionsItemDto>;
  planNameById: ReadonlyMap<string, string>;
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
  onDelete: (dto: SuperadminPlansPromotionsItemDto) => void;
  locale: string;
  tCopy: TranslateFn;
}

export default function SuperadminPlansPromotionsCampaignList({
  promos,
  rawPromoById,
  planNameById,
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
  onDelete,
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
              id="plans-promotions-search"
              name="search"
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
                  : status === 'Inactive'
                    ? tCopy('COPY.INACTIVE')
                    : tCopy('COPY.EXPIRED')}
            </button>
          ))}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="min-h-11 rounded-lg px-3 py-1.5 text-xs font-semibold border border-danger bg-danger-bg text-danger-text hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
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
          promos.map((p) => (
            <SuperadminPlansPromotionsCampaignCard
              key={p.id}
              promo={p}
              dto={rawPromoById.get(p.id)}
              planNameById={planNameById}
              isMutating={isUpdating}
              locale={locale}
              onOpenEdit={onOpenEdit}
              onToggleActive={onToggleActive}
              onDelete={onDelete}
              tCopy={tCopy}
            />
          ))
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
