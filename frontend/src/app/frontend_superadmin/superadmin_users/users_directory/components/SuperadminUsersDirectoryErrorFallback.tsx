/** Feature-local error fallback. Uses a safe localized message and never exposes raw server/exception details. */
/** Responsibility: SuperadminUsersDirectoryErrorFallback; render a feature-local retry/error state without exposing raw exception details or implying that a backend operation succeeded. */
/** Data-Flow: route error boundary -> typed error and retry/reset callback -> safe localized error presentation; raw exception details remain hidden. */
'use client';

import { useTranslations } from 'next-intl';
import { AlertCircle, RotateCcw } from 'lucide-react';

/** Props for the feature-local retryable error fallback. */
type SuperadminUsersDirectoryErrorFallbackProps = {
  /** Framework error with an optional typed backend response envelope. */
  error?: Error & { digest?: string; response?: { data?: { message?: unknown } } };
  /** Retries the framework-owned route boundary. */
  onRetry: () => void;
};

/**
 * Renders the safe retry state for users directory without exposing raw exception details.
 * @param parameter Input required by the declared feature contract. Declared type: SuperadminUsersDirectoryErrorFallbackProps.
 */
export default function SuperadminUsersDirectoryErrorFallback({ onRetry }: SuperadminUsersDirectoryErrorFallbackProps) {
  const t = useTranslations('SUPERADMIN_USERS');
  const message = t('COPY.MODULE_ROUTE_ERROR_MESSAGE');
  return (
    <section className="mx-auto w-full max-w-xl rounded-2xl border border-border bg-card backdrop-blur-md p-8 text-center shadow-xl my-10 space-y-4" role="alert" data-testid="superadmin-users-users-directory-error-fallback">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-bg border border-danger-border text-danger-text mx-auto shadow-md">
        <AlertCircle size={28} />
      </div>
      <div>
        <h2 className="text-xl font-bold text-text-primary">{t('COPY.MODULE_ROUTE_ERROR_TITLE')}</h2>
        <p className="mt-1.5 text-xs sm:text-sm text-text-secondary max-w-md mx-auto">{message}</p>
      </div>
      <div>
        <button
          type="button"
          className="sa-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-semibold text-xs sm:text-sm shadow-md motion-safe:transition-all motion-safe:active:scale-95 cursor-pointer"
          onClick={onRetry}
          data-testid="superadmin-users-users-directory-error-retry"
        >
          <RotateCcw size={16} />
          {t('COPY.RETRY_MODULE_ROUTE')}
        </button>
      </div>
    </section>
  );
}
