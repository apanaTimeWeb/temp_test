'use client';

// RESPONSIBILITY: Route-level error recovery boundary for billing_transactions using semantic tokens.
import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

type ModuleErrorProps = { error: Error & { digest?: string }; reset: () => void };

export default function ModuleError({ reset }: ModuleErrorProps) {
  const t = useTranslations('SUPERADMIN_BILLING');
  return (
    <section className="mx-auto w-full max-w-3xl rounded-2xl border border-danger-border bg-danger-bg p-6 text-text-primary space-y-3" role="alert">
      <div className="flex items-center gap-2 text-danger-text">
        <AlertTriangle size={20} aria-hidden="true" />
        <h2 className="text-lg font-semibold">{t('COPY.MODULE_ROUTE_ERROR_TITLE')}</h2>
      </div>
      <p className="text-sm text-text-secondary">{t('COPY.MODULE_ROUTE_ERROR_MESSAGE')}</p>
      <button
        type="button"
        onClick={reset}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover cursor-pointer"
      >
        <RefreshCcw size={14} aria-hidden="true" />
        <span>{t('COPY.RETRY_MODULE_ROUTE')}</span>
      </button>
    </section>
  );
}
