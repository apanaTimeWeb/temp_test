/** Feature-local retry fallback; never exposes raw server/exception text or stack traces. */
/** Responsibility: SuperadminLibrariesOverviewErrorFallback; render a feature-local retry/error state without exposing raw exception details or implying that a backend operation succeeded. */
'use client';

import { useTranslations } from 'next-intl';
import { AlertCircle, RotateCcw } from 'lucide-react';

type SuperadminLibrariesOverviewErrorFallbackProps = {
  error?: Error & { digest?: string; response?: { data?: { message?: unknown } } };
  onRetry: () => void;
};

/**
 * Renders the safe retry state for libraries overview without exposing raw exception details.
 */
export default function SuperadminLibrariesOverviewErrorFallback({ error, onRetry }: SuperadminLibrariesOverviewErrorFallbackProps) {
  const t = useTranslations('SUPERADMIN_LIBRARIES');
  const responseMessage = error?.response?.data?.message;
  const message = typeof responseMessage === 'string' ? responseMessage : t('COPY.MODULE_ROUTE_ERROR_MESSAGE');
  return (
    <section className="mx-auto w-full max-w-3xl rounded-2xl border border-border bg-card p-6 shadow-card" role="alert" data-testid="superadmin_libraries-libraries_overview-error-fallback">
      <div className="flex items-center gap-3 mb-2">
        <div className="p-2 rounded-xl bg-danger-bg border border-border text-danger-text">
          <AlertCircle size={20} />
        </div>
        <h2 className="text-lg font-bold text-text-primary">{t('COPY.MODULE_ROUTE_ERROR_TITLE')}</h2>
      </div>
      <p className="mt-2 text-xs sm:text-sm text-secondary">{message}</p>
      <button
        type="button"
        className="inline-flex items-center gap-2 min-h-10 px-4 rounded-xl bg-danger text-on-danger text-xs font-bold shadow-card motion-safe:transition-all motion-safe:hover:scale-105 cursor-pointer mt-4"
        onClick={onRetry}
        data-testid="superadmin_libraries-libraries_overview-error-retry"
      >
        <RotateCcw size={14} />
        <span>{t('COPY.RETRY_MODULE_ROUTE')}</span>
      </button>
    </section>
  );
}
