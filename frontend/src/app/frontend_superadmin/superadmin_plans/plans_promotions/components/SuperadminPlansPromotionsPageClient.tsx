'use client';

import SuperadminPlansPromotionsEmptyState from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/components/SuperadminPlansPromotionsEmptyState';
import SuperadminPlansPromotionsKpiGrid from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/components/SuperadminPlansPromotionsKpiGrid';
import SuperadminPlansPromotionsCreateModal from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/components/SuperadminPlansPromotionsCreateModal';
import SuperadminPlansPromotionsListSkeleton from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/components/SuperadminPlansPromotionsListSkeleton';
/** Responsibility: renders the superadmin_plans/plans_promotions route UI wired to live PostgreSQL promotions APIs. */
/** Data-Flow: canonical route -> SuperadminPlansPromotionsPageClient -> useSuperadminPlansPromotions -> view rendering. */

import { useSuperadminPlansPromotionsValidationMessage } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/hooks/useSuperadminPlansPromotionsValidationMessage';
import { useSuperadminPlansPromotions } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/hooks/useSuperadminPlansPromotions';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Tag, Plus, CheckCircle2, Power, RefreshCw, Search, Edit3 } from 'lucide-react';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/utils/SuperadminPlansPromotionsFormatters';
import { SUPERADMIN_BILLING_OVERVIEW_PAGE_CLIENT_FOCUSABLE_SELECTOR } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/constants/SuperadminPlansPromotionsStaticConstants';

/**
 * Renders the `superadmin_plans/plans_promotions` management view.
 */
export default function SuperadminPlansPromotionsPageClient() {
  const translateValidationMessage = useSuperadminPlansPromotionsValidationMessage();
  const promoDialogRef = useRef<HTMLDivElement>(null);
  const createPromoButtonRef = useRef<HTMLButtonElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Active' | 'Expired'>('ALL');
  const {
    tCopy,
    locale,
    promos: pagedPromos,
    rawPromoById,
    meta,
    page,
    setPage,
    promoPreview,
    setPromoPreview,
    showModal,
    editingPromo,
    isLoading,
    isRefreshing,
    refetchPromos,
    errorMessage,
    register,
    handleSubmit,
    errors,
    createPromoMutation,
    updatePromoMutation,
    openCreateModal,
    openEditModal,
    handleTogglePromoActive,
    requestClosePromo,
    handleSavePromo,
    activeCount,
    totalUses,
    totalMaxUses,
    expiredCount,
  } = useSuperadminPlansPromotions();

  const promos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pagedPromos.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (!q) return true;
      return p.code.toLowerCase().includes(q) || p.discount.toLowerCase().includes(q);
    });
  }, [pagedPromos, searchQuery, statusFilter]);

  // Effect contract: attach keyboard handling for the active interactive surface and remove it during cleanup
  useEffect(() => {
    if (!showModal) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const getFocusable = () => Array.from<HTMLElement>(promoDialogRef.current?.querySelectorAll<HTMLElement>(SUPERADMIN_BILLING_OVERVIEW_PAGE_CLIENT_FOCUSABLE_SELECTOR) ?? []).filter((element) => element.offsetParent !== null);
    getFocusable()[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); requestClosePromo(); return; }
      if (event.key !== 'Tab') return;
      const focusable = getFocusable();
      if (focusable.length === 0) { event.preventDefault(); promoDialogRef.current?.focus(); return; }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
      else createPromoButtonRef.current?.focus();
    };
  }, [showModal, requestClosePromo]);

  if (isLoading) {
    return <SuperadminPlansPromotionsListSkeleton />;
  }

  return (
    <div className="w-full max-w-full min-w-0 space-y-6">
      {errorMessage && (
        <div className="rounded-xl border border-border bg-danger-bg p-4 text-xs text-danger-text" role="alert">
          {errorMessage}
        </div>
      )}

      {/* Hero Header Card */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-primary-subtle text-primary-text shadow-xs">
              <Tag className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
                  {tCopy("COPY.BILLING_REVENUE")}
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-success-bg px-2.5 py-0.5 text-xs font-semibold text-success-text">
                  <span className="h-2 w-2 rounded-full bg-success motion-safe:animate-pulse" />
                  Promotions Engine Active
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">
                  {meta.total} Campaigns
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-text-secondary">
                Create, configure, and manage SaaS discount codes, validity windows, and usage caps.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isRefreshing}
              onClick={() => { void refetchPromos(); }}
              data-testid="superadmin_plans_promotions-refresh-btn"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface hover:bg-surface-hover px-3.5 py-2.5 text-xs font-semibold text-text-primary motion-safe:transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
              <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>
            <button
              ref={createPromoButtonRef}
              type="button"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2.5 text-xs font-semibold text-on-primary shadow-card motion-safe:transition-all active:scale-95 cursor-pointer"
              onClick={openCreateModal}
              data-testid="superadmin-billing-billing-overview-create-promo-code-3"
            >
              <Plus size={16} />
              <span>{tCopy("COPY.CREATE_PROMO_CODE")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 Vibrant KPI Cards */}
      <SuperadminPlansPromotionsKpiGrid
        activeCount={activeCount}
        totalUses={totalUses}
        totalMaxUses={totalMaxUses}
        expiredCount={expiredCount}
      />

      {/* Local Preview Card (when created) */}
      {promoPreview && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-card" aria-labelledby="superadmin-promo-local-preview-title" data-testid="superadmin-plans-promotions-local-preview">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-border">
            <div>
              <h2 id="superadmin-promo-local-preview-title" className="text-base font-bold text-text-primary flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-success-text" />
                <span>{promoPreview.code}</span>
              </h2>
            </div>
            <button
              type="button"
              className="rounded-xl border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer motion-safe:transition-all"
              onClick={() => setPromoPreview(null)}
              aria-label={tCopy('COPY.CLOSE_PROMO_CODE_DIALOG')}
              data-testid="superadmin-plans-promotions-dismiss-local-preview"
            >
              {tCopy('COPY.CANCEL')}
            </button>
          </div>
          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-surface p-3">
              <dt className="text-xs text-text-secondary font-semibold uppercase">{tCopy('COPY.COUPON_CODE')}</dt>
              <dd className="mt-1 font-mono font-bold text-base text-text-primary">{promoPreview.code}</dd>
            </div>
            <div className="rounded-xl border border-border bg-surface p-3">
              <dt className="text-xs text-text-secondary font-semibold uppercase">{tCopy('COPY.DISCOUNT')}</dt>
              <dd className="mt-1 font-bold text-base text-success-text">{promoPreview.discount}</dd>
            </div>
            <div className="rounded-xl border border-border bg-surface p-3">
              <dt className="text-xs text-text-secondary font-semibold uppercase">{tCopy('COPY.EXPIRY_DATE')}</dt>
              <dd className="mt-1 font-semibold text-base text-text-primary">{promoPreview.expiry}</dd>
            </div>
            <div className="rounded-xl border border-border bg-surface p-3">
              <dt className="text-xs text-text-secondary font-semibold uppercase">{tCopy('COPY.MAX_USES')}</dt>
              <dd className="mt-1 font-semibold text-base text-text-primary">{promoPreview.maxUses}</dd>
            </div>
          </dl>
        </section>
      )}

      {/* Main Promo Codes List */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-success-bg text-success-text">
              <Tag size={16} />
            </div>
            <span className="font-semibold text-text-primary">Promotional Campaigns</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search code or discount..."
                aria-label="Filter promo codes"
                className="rounded-xl border border-border bg-input pl-8 pr-3 py-1.5 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-focus-ring"
              />
            </div>
            {(['ALL', 'Active', 'Expired'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border cursor-pointer motion-safe:transition-colors ${
                  statusFilter === status
                    ? 'bg-primary text-on-primary border-border-focus'
                    : 'bg-surface text-text-secondary border-border hover:text-text-primary'
                }`}
              >
                {status === 'ALL' ? 'All' : status}
              </button>
            ))}
            <span className="text-xs font-semibold text-text-secondary pl-1">
              {promos.length} Shown
            </span>
          </div>
        </div>

        <div className="grid gap-4">
          {promos.length === 0 ? (
            <div className="py-8 text-center"><SuperadminPlansPromotionsEmptyState /></div>
          ) : (
            promos.map((p) => {
              const isActive = p.status === 'Active';
              const usagePercent =
                p.maxUses > 0 ? Math.min(100, Math.round((p.uses / p.maxUses) * 100)) : 0;
              return (
                <div
                  key={p.id}
                  className="flex flex-col md:flex-row md:items-center justify-between p-4 sm:p-5 rounded-2xl border border-border bg-surface hover:bg-surface-hover motion-safe:transition-all gap-4 shadow-xs"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-success-bg text-success-text shrink-0">
                      <Tag className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-lg font-mono font-bold tracking-widest text-text-primary truncate">{p.code}</h3>
                      <p className="text-xs text-text-secondary mt-1">
                        {tCopy("COPY.DISCOUNT")}{' '}
                        <strong className="text-success-text font-bold">
                          {p.discountAmountMinor !== undefined && p.discountCurrencyCode
                            ? `${FormatCurrency(p.discountAmountMinor, p.discountCurrencyCode, locale)} ${tCopy('COPY.FLAT_AMOUNT')}`
                            : p.discount}
                        </strong>{' '}
                        • {tCopy("COPY.EXPIRES")}{' '}
                        <span className="font-mono text-text-primary">{p.expiry}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 sm:gap-4 w-full md:w-auto">
                    <div className="text-left md:text-right">
                      <p className="text-xs font-bold text-text-primary">
                        {p.uses}{' '}
                        <span className="text-text-secondary font-normal">
                          / {p.maxUses > 0 ? p.maxUses : 'Unlimited'} {tCopy("COPY.USES")}
                        </span>
                      </p>
                      <div className="w-28 h-1.5 bg-card rounded-full mt-2 overflow-hidden border border-border">
                        <div
                          className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(usagePercent)))} bg-success rounded-full`}
                          aria-label={tCopy("COPY.PROMO_CODE_USAGE_ARIA_LABEL", { code: p.code })}
                        />
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold ${
                        isActive
                          ? 'bg-success-bg text-success-text'
                          : 'bg-danger-bg text-danger-text'
                      }`}
                    >
                      {isActive ? tCopy('COPY.ACTIVE') : tCopy('COPY.EXPIRED')}
                    </span>
                    <button
                      type="button"
                      disabled={updatePromoMutation.isPending}
                      onClick={() => {
                        const dto = rawPromoById.get(p.id);
                        if (dto) openEditModal(dto);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-primary-subtle px-3 py-1.5 text-xs font-semibold text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={updatePromoMutation.isPending}
                      onClick={() => {
                        const dto = rawPromoById.get(p.id);
                        if (dto) void handleTogglePromoActive(dto);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold motion-safe:transition-colors disabled:opacity-50 cursor-pointer ${
                        isActive
                          ? 'bg-danger-bg text-danger-text hover:opacity-90'
                          : 'bg-success-bg text-success-text hover:opacity-90'
                      }`}
                    >
                      <Power className="h-3.5 w-3.5" />
                      {isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Server Pagination Controls */}
        {meta.total > 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-text-secondary">
            <span>
              Showing page <strong className="text-text-primary">{meta.page}</strong> of{' '}
              <strong className="text-text-primary">{Math.max(1, meta.totalPages)}</strong> ({meta.total} total campaigns)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!meta.hasPrevPage || page <= 1}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                className="rounded-lg border border-border bg-surface px-3 py-1.5 font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!meta.hasNextPage}
                onClick={() => setPage((prev) => prev + 1)}
                className="rounded-lg border border-border bg-surface px-3 py-1.5 font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Promo Code Modal */}
      <SuperadminPlansPromotionsCreateModal
        showModal={showModal}
        isEditing={Boolean(editingPromo)}
        isSaving={createPromoMutation.isPending || updatePromoMutation.isPending}
        promoDialogRef={promoDialogRef}
        requestClosePromo={requestClosePromo}
        handleSubmit={handleSubmit}
        handleSavePromo={handleSavePromo}
        register={register}
        errors={errors}
        translateValidationMessage={translateValidationMessage}
        tCopy={tCopy}
      />
    </div>
  );
}
