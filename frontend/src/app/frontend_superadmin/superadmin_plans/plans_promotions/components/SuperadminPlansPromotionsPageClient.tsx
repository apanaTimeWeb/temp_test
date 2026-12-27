// RESPONSIBILITY: Orchestrate the promotions management view; delegates data/form logic to useSuperadminPlansPromotions.
// FLOW: Screen -> PageClient -> Hooks -> Hero + SectionBoundary(KpiGrid) + SectionBoundary(CampaignList) + CreateModal.
'use client';

import { useEffect, useRef } from 'react';
import { AlertCircle, CheckCircle2, Plus, RefreshCw, Tag } from 'lucide-react';
import SuperadminPlansPromotionsCampaignList from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/components/SuperadminPlansPromotionsCampaignList';
import SuperadminPlansPromotionsCreateModal from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/components/SuperadminPlansPromotionsCreateModal';
import SuperadminPlansPromotionsKpiGrid from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/components/SuperadminPlansPromotionsKpiGrid';
import SuperadminPlansPromotionsListSkeleton from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/components/SuperadminPlansPromotionsListSkeleton';
import SuperadminPlansPromotionsSectionBoundary from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/components/SuperadminPlansPromotionsSectionBoundary';
import { SUPERADMIN_BILLING_OVERVIEW_PAGE_CLIENT_FOCUSABLE_SELECTOR } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/constants/SuperadminPlansPromotionsStaticConstants';
import { useSuperadminPlansPromotions } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/hooks/useSuperadminPlansPromotions';
import { useSuperadminPlansPromotionsValidationMessage } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/hooks/useSuperadminPlansPromotionsValidationMessage';

export default function SuperadminPlansPromotionsPageClient() {
  const translateValidationMessage = useSuperadminPlansPromotionsValidationMessage();
  const promoDialogRef = useRef<HTMLDivElement>(null);
  const createPromoButtonRef = useRef<HTMLButtonElement>(null);
  const vm = useSuperadminPlansPromotions();
  const { showModal, requestClosePromo } = vm;

  useEffect(() => {
    if (!showModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const returnFocusButton = createPromoButtonRef.current;
    const getFocusable = () =>
      Array.from<HTMLElement>(
        promoDialogRef.current?.querySelectorAll<HTMLElement>(SUPERADMIN_BILLING_OVERVIEW_PAGE_CLIENT_FOCUSABLE_SELECTOR) ?? [],
      ).filter((element) => element.offsetParent !== null);
    getFocusable()[0]?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); void requestClosePromo(); return; }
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
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
      else returnFocusButton?.focus();
    };
  }, [showModal, requestClosePromo]);

  if (vm.isLoading && !vm.showModal) {
    return <SuperadminPlansPromotionsListSkeleton />;
  }

  return (
    <div className="w-full max-w-full min-w-0 space-y-6">
      {vm.errorMessage && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-xs text-danger-text" role="alert">
          <div className="flex items-start gap-2 min-w-0">
            <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
            <span className="min-w-0 flex-1">{vm.tCopy('COPY.PROMO_LOAD_ERROR')}</span>
          </div>
          <button
            type="button"
            onClick={() => void vm.refetchPromos()}
            className="min-h-11 rounded-xl border border-danger bg-card px-3.5 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {vm.tCopy('COPY.RETRY_MODULE_ROUTE')}
          </button>
        </div>
      )}

      {/* Hero Header Card */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-primary-subtle text-primary-text shadow-xs">
              <Tag className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
                  {vm.tCopy('COPY.PROMO_CODES_AND_OFFERS')}
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-success bg-success-bg px-2.5 py-0.5 text-xs font-semibold text-success-text">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full bg-success motion-safe:animate-pulse" />
                  {vm.tCopy('COPY.PROMO_ENGINE_ACTIVE')}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">
                  {vm.tCopy('COPY.PROMO_CAMPAIGNS_BADGE', { count: vm.summary.totalPromotions })}
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-text-secondary">{vm.tCopy('COPY.PROMO_HERO_SUBTITLE')}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={vm.isRefreshing}
              onClick={() => void vm.refetchPromos()}
              data-testid="superadmin_plans_promotions-refresh-btn"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface hover:bg-surface-hover px-3.5 py-2 text-xs font-semibold text-text-primary motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={14} aria-hidden="true" className={vm.isRefreshing ? 'motion-safe:animate-spin' : ''} />
              <span>{vm.isRefreshing ? vm.tCopy('COPY.PROMO_REFRESHING') : vm.tCopy('COPY.PROMO_REFRESH')}</span>
            </button>
            <button
              ref={createPromoButtonRef}
              type="button"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2 text-xs font-semibold text-on-primary shadow-card motion-safe:transition-all motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              onClick={vm.openCreateModal}
              data-testid="superadmin-billing-billing-overview-create-promo-code-3"
            >
              <Plus size={16} aria-hidden="true" />
              <span>{vm.tCopy('COPY.CREATE_PROMO_CODE')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Catalog-wide Interactive KPI Cards */}
      <SuperadminPlansPromotionsSectionBoundary
        sectionName="kpis"
        title={vm.tCopy('COPY.PROMO_SECTION_ERROR_TITLE')}
        message={vm.tCopy('COPY.PROMO_SECTION_ERROR_MESSAGE')}
        retryLabel={vm.tCopy('COPY.RETRY_MODULE_ROUTE')}
      >
        <SuperadminPlansPromotionsKpiGrid
          activeCount={vm.summary.activeCount}
          inactiveCount={vm.summary.inactiveCount}
          totalUses={vm.summary.totalUses}
          totalMaxUses={vm.summary.totalMaxUses}
          expiredCount={vm.summary.expiredCount}
          activeStatusFilter={vm.statusFilter}
          onSelectStatus={vm.setStatusFilter}
        />
      </SuperadminPlansPromotionsSectionBoundary>

      {/* Saved Confirmation Summary */}
      {vm.promoPreview && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-card" aria-labelledby="superadmin-promo-saved-summary-title" data-testid="superadmin-plans-promotions-saved-summary">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-border">
            <h2 id="superadmin-promo-saved-summary-title" className="text-base font-bold text-text-primary flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-success-text" aria-hidden="true" />
              <span>{vm.promoPreview.code}</span>
            </h2>
            <button
              type="button"
              className="min-h-11 rounded-xl border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-all"
              onClick={() => vm.setPromoPreview(null)}
              aria-label={vm.tCopy('COPY.CLOSE_PROMO_CODE_DIALOG')}
              data-testid="superadmin-plans-promotions-dismiss-saved-summary"
            >
              {vm.tCopy('COPY.CANCEL')}
            </button>
          </div>
          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-surface p-3">
              <dt className="text-xs text-text-secondary font-semibold uppercase">{vm.tCopy('COPY.COUPON_CODE')}</dt>
              <dd className="mt-1 font-mono font-bold text-base text-text-primary">{vm.promoPreview.code}</dd>
            </div>
            <div className="rounded-xl border border-border bg-surface p-3">
              <dt className="text-xs text-text-secondary font-semibold uppercase">{vm.tCopy('COPY.DISCOUNT')}</dt>
              <dd className="mt-1 font-bold text-base text-success-text">{vm.promoPreview.discount}</dd>
            </div>
            <div className="rounded-xl border border-border bg-surface p-3">
              <dt className="text-xs text-text-secondary font-semibold uppercase">{vm.tCopy('COPY.EXPIRY_DATE')}</dt>
              <dd className="mt-1 font-semibold text-base text-text-primary">{vm.promoPreview.expiry}</dd>
            </div>
            <div className="rounded-xl border border-border bg-surface p-3">
              <dt className="text-xs text-text-secondary font-semibold uppercase">{vm.tCopy('COPY.MAX_USES')}</dt>
              <dd className="mt-1 font-semibold text-base text-text-primary">{vm.promoPreview.maxUses}</dd>
            </div>
          </dl>
        </section>
      )}

      {/* Server-synced Campaign List & Pagination */}
      <SuperadminPlansPromotionsSectionBoundary
        sectionName="campaigns"
        title={vm.tCopy('COPY.PROMO_SECTION_ERROR_TITLE')}
        message={vm.tCopy('COPY.PROMO_SECTION_ERROR_MESSAGE')}
        retryLabel={vm.tCopy('COPY.RETRY_MODULE_ROUTE')}
      >
        <SuperadminPlansPromotionsCampaignList
          promos={vm.promos}
          rawPromoById={vm.rawPromoById}
          planNameById={vm.planNameById}
          meta={vm.meta}
          page={vm.page}
          setPage={vm.setPage}
          searchQuery={vm.searchQuery}
          setSearchQuery={vm.setSearchQuery}
          statusFilter={vm.statusFilter}
          setStatusFilter={vm.setStatusFilter}
          hasActiveFilters={vm.hasActiveFilters}
          onResetFilters={vm.resetFilters}
          isUpdating={vm.updatePromoMutation.isPending || vm.deletePromoMutation.isPending}
          onOpenEdit={vm.openEditModal}
          onToggleActive={(dto) => void vm.handleTogglePromoActive(dto)}
          onDelete={(dto) => void vm.handleDeletePromo(dto)}
          locale={vm.locale}
          tCopy={vm.tCopy}
        />
      </SuperadminPlansPromotionsSectionBoundary>

      <SuperadminPlansPromotionsCreateModal
        showModal={vm.showModal}
        isEditing={Boolean(vm.editingPromo)}
        isSaving={vm.createPromoMutation.isPending || vm.updatePromoMutation.isPending}
        planOptions={vm.planOptions}
        isPlanOptionsLoading={vm.isPlanOptionsLoading}
        promoDialogRef={promoDialogRef}
        requestClosePromo={() => void vm.requestClosePromo()}
        handleSubmit={vm.handleSubmit}
        handleSavePromo={vm.handleSavePromo}
        register={vm.register}
        watch={vm.watch}
        setValue={vm.setValue}
        setFocus={vm.setFocus}
        errors={vm.errors}
        translateValidationMessage={translateValidationMessage}
        tCopy={vm.tCopy}
      />
    </div>
  );
}
