/** Feature-local retry fallback for subscriptions_active_subscribers; never renders raw exception details or stack traces. */
/** Responsibility: SuperadminSubscriptionsActiveSubscribersErrorFallback; render a feature-local retry/error state without exposing raw exception details or implying that a backend operation succeeded. */
/** Data-Flow: route error boundary -> typed error and retry/reset callback -> safe localized error presentation; raw exception details remain hidden. */
'use client';

import { useTranslations } from 'next-intl';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

/**
 * Defines the public SuperadminSubscriptionsActiveSubscribersErrorFallbackProps contract for subscriptions active subscribers. Optionality and nullability follow the declared fields; no additional backend guarantees are implied.
 * @property error User-safe error or explanatory message; raw exception details are not implied. Declared type: Error & { digest?: string; }.
 * @property reset Value defined by the existing feature-local contract. Declared type: () => void.
 */
export type SuperadminSubscriptionsActiveSubscribersErrorFallbackProps = { error: Error & { digest?: string }; reset: () => void };

/**
 * Renders the safe retry state for subscriptions active subscribers without exposing raw exception details.
 * @param parameter Input required by the declared feature contract. Declared type: SuperadminSubscriptionsActiveSubscribersErrorFallbackProps.
 */
export default function SuperadminSubscriptionsActiveSubscribersErrorFallback({ reset }: SuperadminSubscriptionsActiveSubscribersErrorFallbackProps) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  return (
    <section className="mx-auto w-full max-w-xl rounded-2xl border border-border bg-card p-6 sm:p-8 text-center shadow-card flex flex-col items-center justify-center" role="alert" data-testid="superadmin_subscriptions_active_subscribers-subscriptions_active_subscribers-error-fallback">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-danger-bg text-danger-text shadow-inner">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h2 className="text-lg sm:text-xl font-bold text-text-primary">{t('COPY.MODULE_ROUTE_ERROR_TITLE')}</h2>
      <p className="mt-2 text-xs sm:text-sm text-text-secondary max-w-md">{t('COPY.MODULE_ROUTE_ERROR_MESSAGE')}</p>
      <button
        type="button"
        className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-danger px-5 py-2.5 text-xs sm:text-sm font-semibold text-on-danger shadow-card motion-safe:transition-all motion-safe:active:scale-95 cursor-pointer"
        onClick={reset}
        data-testid="superadmin_subscriptions_active_subscribers-subscriptions_active_subscribers-error-retry"
      >
        <RefreshCcw className="h-4 w-4" />
        <span>{t('COPY.RETRY_MODULE_ROUTE')}</span>
      </button>
    </section>
  );
}
