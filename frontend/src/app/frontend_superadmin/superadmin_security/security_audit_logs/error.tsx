'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function SecurityAuditLogsError({ reset }: ErrorProps) {
  const t = useTranslations('SUPERADMIN_AUDIT_LOGS_COPY');
  return (
    <div
      role="alert"
      className="mx-auto my-12 max-w-lg rounded-2xl border border-danger bg-danger-bg p-6 text-center shadow-card backdrop-blur-md"
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-danger-bg text-danger-text border border-border">
        <AlertTriangle size={24} aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-bold text-text-primary">{t('route_error_title')}</h3>
      <p className="mt-1.5 text-xs text-danger-text">
        {t('route_error_desc')}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-danger px-4 py-2 text-xs font-semibold text-on-danger hover:bg-danger-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
      >
        <RotateCcw size={14} aria-hidden="true" />
        <span>{t('route_error_retry')}</span>
      </button>
    </div>
  );
}
