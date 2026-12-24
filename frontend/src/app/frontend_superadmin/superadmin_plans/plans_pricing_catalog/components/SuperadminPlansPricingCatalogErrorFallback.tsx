/** Feature-local retry fallback for plans_pricing_catalog; never renders raw exception details or stack traces. */
/** Responsibility: SuperadminPlansPricingCatalogErrorFallback; render a feature-local retry/error state without exposing raw exception details or implying that a backend operation succeeded. */
/** Data-Flow: route error boundary -> typed error and retry/reset callback -> safe localized error presentation; raw exception details remain hidden. */
'use client';

import { useTranslations } from 'next-intl';
import { AlertTriangle, RefreshCw } from 'lucide-react';

/**
 * Defines the public SuperadminPlansPricingCatalogErrorFallbackProps contract for plans pricing catalog. Optionality and nullability follow the declared fields; no additional backend guarantees are implied.
 * @property error User-safe error or explanatory message; raw exception details are not implied. Declared type: Error & { digest?: string; }.
 * @property reset Value defined by the existing feature-local contract. Declared type: () => void.
 */
export type SuperadminPlansPricingCatalogErrorFallbackProps = { error: Error & { digest?: string }; reset: () => void };

/**
 * Renders the safe retry state for plans pricing catalog without exposing raw exception details.
 * @param parameter Input required by the declared feature contract. Declared type: SuperadminPlansPricingCatalogErrorFallbackProps.
 */
export default function SuperadminPlansPricingCatalogErrorFallback({ reset }: SuperadminPlansPricingCatalogErrorFallbackProps) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  return (
    <section className="mx-auto w-full max-w-3xl rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-card" role="alert" data-testid="superadmin_plans_pricing_catalog-plans_pricing_catalog-error-fallback">
      <div className="flex items-center gap-3 mb-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-danger-bg text-danger-text">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <h2 className="text-lg font-bold text-text-primary">{t('COPY.MODULE_ROUTE_ERROR_TITLE')}</h2>
      </div>
      <p className="mt-2 text-sm text-text-secondary">{t('COPY.MODULE_ROUTE_ERROR_MESSAGE')}</p>
      <button
        type="button"
        className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-danger px-5 py-2.5 text-xs font-semibold text-on-danger shadow-card motion-safe:transition-all motion-safe:active:scale-95 cursor-pointer"
        onClick={reset}
        data-testid="superadmin_plans_pricing_catalog-plans_pricing_catalog-error-retry"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        <span>{t('COPY.RETRY_MODULE_ROUTE')}</span>
      </button>
    </section>
  );
}
