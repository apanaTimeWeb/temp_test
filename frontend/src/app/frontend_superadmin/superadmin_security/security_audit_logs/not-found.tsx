import Link from 'next/link';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { SUPERADMIN_SECURITY_AUDIT_LOGS_ROUTES } from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/config/superadmin_security_audit_logs.url_config';

export default async function SecurityAuditLogsNotFound() {
  const t = await getTranslations('SUPERADMIN_AUDIT_LOGS_COPY');
  return (
    <section className="mx-auto w-full max-w-2xl rounded-2xl border border-border bg-card p-8 text-center shadow-card my-12 space-y-4" role="status">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-subtle border border-border text-primary-text mx-auto shadow-card">
        <ShieldAlert size={28} aria-hidden="true" />
      </div>
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-text-primary">{t('not_found_title')}</h1>
        <p className="mt-1.5 text-xs sm:text-sm text-text-secondary max-w-md mx-auto">
          {t('not_found_desc')}
        </p>
      </div>
      <div>
        <Link
          className="inline-flex min-h-11 items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-bold text-xs sm:text-sm shadow-card motion-safe:transition-all motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          href={SUPERADMIN_SECURITY_AUDIT_LOGS_ROUTES.SUPERADMIN_SECURITY_AUDIT_LOGS_URLS.SECURITY_OVERVIEW}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>{t('not_found_back')}</span>
        </Link>
      </div>
    </section>
  );
}
