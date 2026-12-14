'use client';

import { SUPERADMIN_NAVIGATION_ROUTES } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/config/superadmin_plans_promotions.url_config.ts';
import SuperadminPlansPromotionsEmptyState from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/components/SuperadminPlansPromotionsEmptyState';
import SuperadminPlansPromotionsKpiGrid from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/components/SuperadminPlansPromotionsKpiGrid';
import SuperadminPlansPromotionsCreateModal from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/components/SuperadminPlansPromotionsCreateModal';
/** Responsibility: renders the superadmin_billing overview route UI; the module Main remains a thin composition boundary. */
/** Data-Flow: canonical route -> SuperadminPlansPromotionsPageClient -> useSuperadminPlansPromotions -> view rendering. */

import { useSuperadminPlansPromotionsValidationMessage } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/hooks/useSuperadminPlansPromotionsValidationMessage';
import { useSuperadminPlansPromotions } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/hooks/useSuperadminPlansPromotions';
import { useEffect, useRef } from 'react';
import { Tag, Plus, Percent, TrendingUp, Clock, CheckCircle2, Power } from 'lucide-react';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/utils/SuperadminPlansPromotionsFormatters';
import { SUPERADMIN_BILLING_OVERVIEW_PAGE_CLIENT_FOCUSABLE_SELECTOR } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/constants/SuperadminPlansPromotionsStaticConstants';

/**
 * Renders the `superadmin_billing` view owned by `SuperadminPlansPromotionsPageClient`.
 */
export default function SuperadminPlansPromotionsPageClient() {
  const translateValidationMessage = useSuperadminPlansPromotionsValidationMessage();
  const promoDialogRef = useRef<HTMLDivElement>(null);
  const createPromoButtonRef = useRef<HTMLButtonElement>(null);
  const {
    tCopy,
    locale,
    promos,
    rawPromoById,
    promoPreview,
    setPromoPreview,
    showModal,
    setShowModal,
    register,
    handleSubmit,
    reset,
    errors,
    createPromoMutation,
    updatePromoMutation,
    handleTogglePromoActive,
    requestClosePromo,
    handleSavePromo,
    activeCount,
    totalUses,
    totalMaxUses,
    expiredCount,
  } = useSuperadminPlansPromotions();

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

  return (
    <div className="w-full max-w-full min-w-0 space-y-6">
      {/* Notice Banner */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-700 dark:text-amber-300" role="status">
        {tCopy("COPY.INVOICE_AND_PROMOTION_ENTRIES_ARE_LOCAL_DEMONSTRATION_DATA_PROMO_CHANGES_ARE_PREVIEWS_AND_ARE_NOT_LIVE_BILLING_CHANGES")}
      </div>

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
                  {promos.length} Active Campaigns
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-text-secondary">
                {tCopy("COPY.SAMPLE_PROMO_CODES")}
              </p>
            </div>
          </div>
          <button
            ref={createPromoButtonRef}
            type="button"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2.5 text-xs font-semibold text-on-primary shadow-card motion-safe:transition-all active:scale-95 cursor-pointer"
            onClick={() => { reset({ code: '', discount: '', expiry: '', maxUses: 100 }); setShowModal(true); }}
            data-testid="superadmin-billing-billing-overview-create-promo-code-3"
          >
            <Plus size={16} />
            <span>{tCopy("COPY.CREATE_PROMO_CODE")}</span>
          </button>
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
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-success-bg text-success-text">
              <Tag size={16} />
            </div>
            <span className="font-semibold text-text-primary">{tCopy("COPY.SAMPLE_PROMO_CODES")}</span>
          </div>
          <span className="text-xs font-semibold text-text-secondary">
            {promos.length} Campaigns
          </span>
        </div>

        <p className="text-xs text-text-secondary mb-5">
          {tCopy("COPY.ILLUSTRATIVE_CODES_ONLY_THEY_CANNOT_BE_REDEEMED_AND_DO_NOT_APPLY_TO_LIVE_TENANTS")}
        </p>

        <div className="grid gap-4">
          {promos.length === 0 ? (
            <div className="py-8 text-center"><SuperadminPlansPromotionsEmptyState /></div>
          ) : (
            promos.map((p) => {
              const isActive = p.status === 'Active';
              const usagePercent = Math.min(100, Math.round((p.uses / p.maxUses) * 100));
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

                  <div className="flex flex-wrap items-center justify-between md:justify-end gap-4 sm:gap-6 w-full md:w-auto">
                    <div className="text-left md:text-right">
                      <p className="text-xs font-bold text-text-primary">
                        {p.uses} <span className="text-text-secondary font-normal">/ {p.maxUses} {tCopy("COPY.USES")}</span>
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
      </div>

      {/* Promo Code Modal */}
      <SuperadminPlansPromotionsCreateModal
        showModal={showModal}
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
