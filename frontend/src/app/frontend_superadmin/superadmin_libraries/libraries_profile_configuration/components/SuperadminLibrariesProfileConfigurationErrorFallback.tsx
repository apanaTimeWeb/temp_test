/** Feature-local retry fallback for libraries_profile_configuration; never renders raw exception details or stack traces. */
/** Responsibility: SuperadminLibrariesProfileConfigurationErrorFallback; render a feature-local retry/error state without exposing raw exception details or implying that a backend operation succeeded. */
/** Data-Flow: route error boundary -> typed error and retry/reset callback -> safe localized error presentation; raw exception details remain hidden. */
'use client';

import { useTranslations } from 'next-intl';
import { AlertCircle, RotateCcw } from 'lucide-react';

/**
 * Defines the public SuperadminLibrariesProfileConfigurationErrorFallbackProps contract for libraries profile configuration. Optionality and nullability follow the declared fields; no additional backend guarantees are implied.
 * @property error User-safe error or explanatory message; raw exception details are not implied. Declared type: Error & { digest?: string; }.
 * @property reset Value defined by the existing feature-local contract. Declared type: () => void.
 */
export type SuperadminLibrariesProfileConfigurationErrorFallbackProps = { error: Error & { digest?: string }; reset: () => void };

/**
 * Renders the safe retry state for libraries profile configuration without exposing raw exception details.
 * @param parameter Input required by the declared feature contract. Declared type: SuperadminLibrariesProfileConfigurationErrorFallbackProps.
 */
export default function SuperadminLibrariesProfileConfigurationErrorFallback({ reset }: SuperadminLibrariesProfileConfigurationErrorFallbackProps) {
  const t = useTranslations('SUPERADMIN_SYSTEM');
  return (
    <section className="mx-auto w-full max-w-xl rounded-2xl border border-border bg-card p-8 text-center shadow-card my-10 space-y-4" role="alert" data-testid="superadmin_libraries_profile_configuration-libraries_profile_configuration-error-fallback">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-bg border border-border text-danger-text mx-auto shadow-card">
        <AlertCircle size={28} />
      </div>
      <div>
        <h2 className="text-xl font-bold text-text-primary">{t('COPY.MODULE_ROUTE_ERROR_TITLE')}</h2>
        <p className="mt-1.5 text-xs sm:text-sm text-text-secondary max-w-md mx-auto">{t('COPY.MODULE_ROUTE_ERROR_MESSAGE')}</p>
      </div>
      <div>
        <button
          type="button"
          className="sa-btn-primary inline-flex min-h-11 items-center gap-2 px-5 py-2.5 rounded-xl bg-danger text-on-danger font-semibold text-xs sm:text-sm shadow-card motion-safe:transition-all motion-safe:active:scale-95 cursor-pointer"
          onClick={reset}
          data-testid="superadmin_libraries_profile_configuration-libraries_profile_configuration-error-retry"
        >
          <RotateCcw size={15} />
          {t('COPY.RETRY_MODULE_ROUTE')}
        </button>
      </div>
    </section>
  );
}
